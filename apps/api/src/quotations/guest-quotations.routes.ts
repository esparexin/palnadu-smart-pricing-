import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  GuestProfileDtoSchema,
  GuestProfileUpdateSchema,
  GuestQuotationDetailSchema,
  GuestQuotationEmailUpdateSchema,
  GuestQuotationListResponseSchema,
  IdParamSchema as GuestIdParamSchema,
  PublicShopQuerySchema,
} from '@palnadu/contracts';
import {
  findGuestQuotationById,
  listGuestQuotations,
  refreshGuestSessionExpiry,
  toGuestProfileDto,
  updateGuestProfile,
  updateGuestQuotationEmail,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { errorResponse } from '../auth/auth.guards.js';
import { resolvePublicShopContext } from '../auth/shop-context.guards.js';
import { guestQuotationPdfRoutes } from './guest-quotations-pdf.routes.js';
import {
  computeGuestExpiry,
  createGuestCsrfProtection,
  getOrCreateGuestSession,
  requirePublicGuestContext,
  resolveGuestSession,
  setGuestSessionCookie,
  setPrivateGuestHeaders,
} from './guest-session.helpers.js';

export interface GuestQuotationsRouteOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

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
        querystring: PublicShopQuerySchema,
        response: {
          200: GuestQuotationListResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;
      const resolved = await resolveGuestSession(request, database, shop);
      if (!resolved) {
        return GuestQuotationListResponseSchema.parse({ profile: null, quotations: [] });
      }
      const nextExpiry = computeGuestExpiry(config);
      const refreshed =
        (await refreshGuestSessionExpiry(database.db, resolved.session.id, nextExpiry)) ??
        resolved.session;
      setGuestSessionCookie(reply, shop, resolved.token, config, nextExpiry);
      const quotations = await listGuestQuotations(database.db, shop.id, refreshed);
      return GuestQuotationListResponseSchema.parse({
        profile: toGuestProfileDto(refreshed),
        quotations,
      });
    },
  );

  app.patch(
    '/guest/profile',
    {
      preHandler: csrfCheck,
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
      schema: {
        querystring: PublicShopQuerySchema,
        body: GuestProfileUpdateSchema,
        response: {
          200: GuestProfileDtoSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;
      const session = await getOrCreateGuestSession(
        request,
        reply,
        database,
        config,
        shop,
        request.body,
      );
      const updated = await updateGuestProfile(database.db, session, request.body);
      return GuestProfileDtoSchema.parse(toGuestProfileDto(updated));
    },
  );

  app.get(
    '/guest/quotations/:id',
    {
      schema: {
        params: GuestIdParamSchema,
        querystring: PublicShopQuerySchema,
        response: {
          200: GuestQuotationDetailSchema,
          400: ApiErrorResponseSchema,
          401: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      const ctx = await requirePublicGuestContext(request, reply, database, request.query.shopSlug);
      if (!ctx) return;
      const detail = await findGuestQuotationById(
        database.db,
        ctx.shop.id,
        ctx.session,
        request.params.id,
      );
      if (!detail) {
        return reply
          .status(404)
          .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation not found', request.id));
      }
      return GuestQuotationDetailSchema.parse(detail);
    },
  );

  app.patch(
    '/guest/quotations/:id/email',
    {
      preHandler: csrfCheck,
      config: { rateLimit: { max: 15, timeWindow: '1 minute' } },
      schema: {
        params: GuestIdParamSchema,
        querystring: PublicShopQuerySchema,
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
      const ctx = await requirePublicGuestContext(request, reply, database, request.query.shopSlug);
      if (!ctx) return;
      const updated = await updateGuestQuotationEmail(
        database.db,
        ctx.shop.id,
        ctx.session,
        request.params.id,
        request.body.customerEmail,
      );
      if (!updated) {
        return reply
          .status(404)
          .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation not found', request.id));
      }
      return GuestQuotationDetailSchema.parse(updated);
    },
  );

  await rawApp.register(guestQuotationPdfRoutes, { database });
};
