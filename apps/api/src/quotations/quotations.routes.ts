import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  CustomerEnquiryCreateSchema,
  CustomerEnquiryResponseSchema,
} from '@palnadu/contracts';
import {
  dispatchQuotationWhatsAppEstimate,
  eq,
  normalizeGuestEmail,
  quotationRequests,
  submitQuotationEnquiry,
  syncGuestSessionFromEnquiry,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { errorResponse } from '../auth/auth.guards.js';
import {
  computeGuestExpiry,
  createGuestCsrfProtection,
  getOrCreateGuestSession,
  resolveGuestSession,
  setGuestSessionCookie,
} from './guest-session.helpers.js';

export interface QuotationsRouteOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

function readErrorCode(err: unknown): string | undefined {
  return typeof err === 'object' && err !== null && 'code' in err
    ? (err as { code?: string }).code
    : undefined;
}

function matchedVerifiedAt(
  existingGuest: Awaited<ReturnType<typeof resolveGuestSession>>,
  customerEmail?: string | null,
): Date | null {
  const email = normalizeGuestEmail(customerEmail);
  if (!existingGuest || !email || !existingGuest.session.emailVerifiedAt) return null;
  return normalizeGuestEmail(existingGuest.session.verifiedEmail) === email
    ? existingGuest.session.emailVerifiedAt
    : null;
}

async function attachEnquiryGuestSession(
  request: Parameters<typeof resolveGuestSession>[0],
  reply: Parameters<typeof setGuestSessionCookie>[0],
  database: DatabaseClient,
  config: ServerConfig,
  existingGuest: Awaited<ReturnType<typeof resolveGuestSession>>,
  createdId: string,
  body: { customerName: string; customerEmail?: string | null; customerPhone?: string | null },
) {
  if (existingGuest) {
    const expiry = computeGuestExpiry(config);
    await syncGuestSessionFromEnquiry(database.db, existingGuest.session, body, expiry);
    setGuestSessionCookie(reply, existingGuest.token, config, expiry);
    return;
  }
  const newSession = await getOrCreateGuestSession(request, reply, database, config, body);
  await database.db
    .update(quotationRequests)
    .set({ guestSessionId: newSession.id })
    .where(eq(quotationRequests.id, createdId));
}

async function maybeDispatchWhatsApp(
  config: ServerConfig,
  database: DatabaseClient,
  quotation: { id: string; customerPhone: string | null; deliveryStatus: string | null },
  isReplay: boolean,
  logError: (err: unknown, msg: string) => void,
) {
  const current = quotation.deliveryStatus ?? 'not_applicable';
  if (!config.whatsappAutoDispatchEnabled || isReplay || !quotation.customerPhone) {
    return current;
  }
  try {
    const res = await dispatchQuotationWhatsAppEstimate(database.db, quotation.id);
    return res.deliveryStatus;
  } catch (err) {
    logError(err, 'Failed to dispatch automated WhatsApp quotation');
    return 'failed';
  }
}

export const quotationsRoutes: FastifyPluginAsync<QuotationsRouteOptions> = async (
  rawApp,
  options,
) => {
  const { config, database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const csrfCheck = createGuestCsrfProtection(config);

  app.post(
    '/enquiries',
    {
      preHandler: csrfCheck,
      config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
      schema: {
        body: CustomerEnquiryCreateSchema,
        response: {
          201: CustomerEnquiryResponseSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const existingGuest = await resolveGuestSession(request, database);
        const { quotation: created, isReplay } = await submitQuotationEnquiry(
          database.db,
          request.body,
          {
            guestSessionId: existingGuest?.session.id ?? null,
            emailVerifiedAt: matchedVerifiedAt(existingGuest, request.body.customerEmail),
          },
        );

        if (!isReplay) {
          await attachEnquiryGuestSession(
            request,
            reply,
            database,
            config,
            existingGuest,
            created.id,
            request.body,
          );
        }

        const deliveryStatus = await maybeDispatchWhatsApp(
          config,
          database,
          created,
          isReplay,
          (err, msg) => request.log.error(err, msg),
        );

        return reply.status(201).send({
          id: created.id,
          referenceNumber: created.referenceNumber,
          status: 'submitted',
          deliveryStatus: deliveryStatus as
            'not_applicable' | 'pending' | 'sent' | 'delivered' | 'failed',
          emailDeliveryStatus: (created.emailDeliveryStatus ?? 'not_applicable') as
            'not_applicable' | 'pending' | 'sent' | 'failed',
          emailVerified: Boolean(created.emailVerifiedAt),
          createdAt: created.createdAt.toISOString(),
        });
      } catch (err: unknown) {
        const code = readErrorCode(err);
        if (code === 'PRODUCT_NOT_FOUND' || code === 'VARIANT_NOT_FOUND') {
          const fallback = code === 'PRODUCT_NOT_FOUND' ? 'Product not found' : 'Variant not found';
          return reply
            .status(404)
            .send(errorResponse(code, err instanceof Error ? err.message : fallback, request.id));
        }
        throw err;
      }
    },
  );
};
