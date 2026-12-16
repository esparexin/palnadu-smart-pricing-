import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ApiErrorResponseSchema,
  CustomerEnquiryCreateSchema,
  CustomerEnquiryResponseSchema,
  SlugSchema,
} from '@palnadu/contracts';
import {
  and,
  dispatchQuotationWhatsAppEstimate,
  eq,
  quotationRequests,
  submitQuotationEnquiry,
  syncGuestSessionFromEnquiry,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { errorResponse } from '../auth/auth.guards.js';
import { resolvePublicShopContext, type ResolvedPublicShop } from '../auth/shop-context.guards.js';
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

const PublicShopQuerySchema = z.object({ shopSlug: SlugSchema.optional() }).strict();

function readErrorCode(err: unknown): string | undefined {
  return typeof err === 'object' && err !== null && 'code' in err
    ? (err as { code?: string }).code
    : undefined;
}

async function attachEnquiryGuestSession(
  request: Parameters<typeof resolveGuestSession>[0],
  reply: Parameters<typeof setGuestSessionCookie>[0],
  database: DatabaseClient,
  config: ServerConfig,
  shop: ResolvedPublicShop,
  existingGuest: Awaited<ReturnType<typeof resolveGuestSession>>,
  createdId: string,
  body: { customerName: string; customerEmail?: string | null; customerPhone?: string | null },
) {
  if (existingGuest) {
    const expiry = computeGuestExpiry(config);
    await syncGuestSessionFromEnquiry(database.db, existingGuest.session, body, expiry);
    setGuestSessionCookie(reply, shop, existingGuest.token, config, expiry);
    return;
  }
  const newSession = await getOrCreateGuestSession(request, reply, database, config, shop, body);
  await database.db
    .update(quotationRequests)
    .set({ guestSessionId: newSession.id })
    .where(and(eq(quotationRequests.id, createdId), eq(quotationRequests.shopId, shop.id)));
}

async function maybeDispatchWhatsApp(
  config: ServerConfig,
  database: DatabaseClient,
  shopId: string,
  quotation: { id: string; customerPhone: string | null; deliveryStatus: string | null },
  isReplay: boolean,
  logError: (err: unknown, msg: string) => void,
) {
  const current = quotation.deliveryStatus ?? 'not_applicable';
  if (!config.whatsappAutoDispatchEnabled || isReplay || !quotation.customerPhone) {
    return current;
  }
  try {
    const res = await dispatchQuotationWhatsAppEstimate(database.db, shopId, quotation.id);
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
        querystring: PublicShopQuerySchema,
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
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;

      try {
        const existingGuest = await resolveGuestSession(request, database, shop);
        const { quotation: created, isReplay } = await submitQuotationEnquiry(
          database.db,
          shop.id,
          request.body,
          { guestSessionId: existingGuest?.session.id ?? null },
        );

        if (!isReplay) {
          await attachEnquiryGuestSession(
            request,
            reply,
            database,
            config,
            shop,
            existingGuest,
            created.id,
            request.body,
          );
        }

        const deliveryStatus = await maybeDispatchWhatsApp(
          config,
          database,
          shop.id,
          created,
          isReplay,
          (err, msg) => request.log.error(err, msg),
        );

        return reply.status(201).send({
          id: created.id,
          referenceNumber: created.referenceNumber,
          status: created.status as 'submitted' | 'issued',
          deliveryStatus: deliveryStatus as
            'not_applicable' | 'pending' | 'sent' | 'delivered' | 'failed',
          expectedResponseText: created.expectedResponseText ?? null,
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
