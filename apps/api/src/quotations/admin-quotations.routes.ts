import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminQuotationDetailSchema,
  AdminQuotationListQuerySchema,
  AdminQuotationListResponseSchema,
  ApiErrorResponseSchema,
  PERMISSION_GROUPS,
  QuotationMetricsResponseSchema,
} from '@palnadu/contracts';
import {
  findQuotationById,
  getQuotationMetrics,
  listQuotations,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import {
  adminQuotationActionRoutes,
  QuotationIdParamSchema,
} from './admin-quotation-actions.routes.js';

export interface AdminQuotationsRouteOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

export const adminQuotationsRoutes: FastifyPluginAsync<AdminQuotationsRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.QUOTATIONS_READ),
    requireShopContext(database),
  ];

  app.get(
    '/quotations',
    {
      preHandler: adminRead,
      schema: {
        querystring: AdminQuotationListQuerySchema,
        response: {
          200: AdminQuotationListResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
        },
      },
    },
    async (request) =>
      AdminQuotationListResponseSchema.parse(
        await listQuotations(database.db, request.shop!.id, request.query),
      ),
  );

  app.get(
    '/quotations/metrics',
    {
      preHandler: adminRead,
      schema: {
        response: {
          200: QuotationMetricsResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
        },
      },
    },
    async (request) =>
      QuotationMetricsResponseSchema.parse(
        await getQuotationMetrics(database.db, request.shop!.id),
      ),
  );

  app.get(
    '/quotations/:id',
    {
      preHandler: adminRead,
      schema: {
        params: QuotationIdParamSchema,
        response: {
          200: AdminQuotationDetailSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const quotation = await findQuotationById(database.db, request.shop!.id, request.params.id);
      if (!quotation) {
        return reply
          .status(404)
          .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation request not found', request.id));
      }
      return AdminQuotationDetailSchema.parse(quotation);
    },
  );

  await rawApp.register(adminQuotationActionRoutes, { database });
};
