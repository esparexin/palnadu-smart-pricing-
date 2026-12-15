import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ApiErrorResponseSchema,
  GuestEmailActionResponseSchema,
  GuestProfileDtoSchema,
  GuestProfileUpdateSchema,
  GuestQuotationDetailSchema,
  GuestQuotationEmailUpdateSchema,
  GuestQuotationListResponseSchema,
} from '@palnadu/contracts';
import {
  findGuestQuotationById,
  isQuotationIssued,
  listGuestQuotations,
  refreshGuestSessionExpiry,
  renderQuotationPdf,
  toGuestProfileDto,
  updateGuestProfile,
  updateGuestQuotationEmail,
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
  setPrivateGuestHeaders,
} from './guest-session.helpers.js';

export interface GuestQuotationsRouteOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

const IdParamSchema = z.object({ id: z.string().uuid() }).strict();

export const guestQuotationsRoutes: FastifyPluginAsync<GuestQuotationsRouteOptions> = async (
  rawApp,
  options,
) => {
  const { config, database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const csrfCheck = createGuestCsrfProtection(config);

  app.get(
    '/guest/quotations',
    {
      schema: {
        response: { 200: GuestQuotationListResponseSchema },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      const resolved = await resolveGuestSession(request, database);
      if (!resolved) {
        return { profile: null, quotations: [] };
      }
      const nextExpiry = computeGuestExpiry(config);
      const refreshed =
        (await refreshGuestSessionExpiry(database.db, resolved.session.id, nextExpiry)) ??
        resolved.session;
      setGuestSessionCookie(reply, resolved.token, config, nextExpiry);
      const quotations = await listGuestQuotations(database.db, refreshed);
      return { profile: toGuestProfileDto(refreshed), quotations };
    },
  );

  app.patch(
    '/guest/profile',
    {
      preHandler: csrfCheck,
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
      schema: {
        body: GuestProfileUpdateSchema,
        response: {
          200: GuestProfileDtoSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      const session = await getOrCreateGuestSession(request, reply, database, config, request.body);
      const updated = await updateGuestProfile(database.db, session, request.body);
      return toGuestProfileDto(updated);
    },
  );

  app.get(
    '/guest/quotations/:id',
    {
      schema: {
        params: IdParamSchema,
        response: {
          200: GuestQuotationDetailSchema,
          401: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      const resolved = await resolveGuestSession(request, database);
      if (!resolved) {
        return reply
          .status(401)
          .send(errorResponse('GUEST_SESSION_REQUIRED', 'Guest session required', request.id));
      }
      const detail = await findGuestQuotationById(database.db, resolved.session, request.params.id);
      if (!detail) {
        return reply
          .status(404)
          .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation not found', request.id));
      }
      return detail;
    },
  );

  app.patch(
    '/guest/quotations/:id/email',
    {
      preHandler: csrfCheck,
      config: { rateLimit: { max: 15, timeWindow: '1 minute' } },
      schema: {
        params: IdParamSchema,
        body: GuestQuotationEmailUpdateSchema,
        response: {
          200: GuestQuotationDetailSchema,
          400: ApiErrorResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      const resolved = await resolveGuestSession(request, database);
      if (!resolved) {
        return reply
          .status(401)
          .send(errorResponse('GUEST_SESSION_REQUIRED', 'Guest session required', request.id));
      }
      const updated = await updateGuestQuotationEmail(
        database.db,
        resolved.session,
        request.params.id,
        request.body.customerEmail,
      );
      if (!updated) {
        return reply
          .status(404)
          .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation not found', request.id));
      }
      return updated;
    },
  );

  rawApp.get('/guest/quotations/:id/pdf', async (request, reply) => {
    setPrivateGuestHeaders(reply);
    const parsedParams = IdParamSchema.safeParse(request.params);
    if (!parsedParams.success) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Invalid quotation ID', request.id));
    }
    const resolved = await resolveGuestSession(request, database);
    if (!resolved) {
      return reply
        .status(401)
        .send(errorResponse('GUEST_SESSION_REQUIRED', 'Guest session required', request.id));
    }
    const detail = await findGuestQuotationById(
      database.db,
      resolved.session,
      parsedParams.data.id,
    );
    if (!detail) {
      return reply
        .status(404)
        .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation not found', request.id));
    }
    if (!isQuotationIssued(detail.status) || !detail.issuedDocument) {
      return reply
        .status(409)
        .send(
          errorResponse(
            'QUOTATION_NOT_ISSUED',
            'Official PDF is available only after quotation issuance',
            request.id,
          ),
        );
    }

    const pdfBuffer = renderQuotationPdf(detail.issuedDocument);
    const safeRef = detail.referenceNumber.replace(/[^A-Za-z0-9_-]/g, '');
    reply.header('Content-Type', 'application/pdf');
    reply.header('Content-Disposition', `attachment; filename="Quotation-${safeRef}.pdf"`);
    reply.header('Cache-Control', 'private, no-store');
    return reply.send(pdfBuffer);
  });

  void GuestEmailActionResponseSchema;
};
