import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  AdminQuotationDetailSchema,
  AdminQuotationItemsResolveSchema,
  AdminQuotationListQuerySchema,
  AdminQuotationListResponseSchema,
  AdminQuotationStatusUpdateSchema,
  ApiErrorResponseSchema,
  PERMISSION_GROUPS,
  QuotationMetricsResponseSchema,
} from '@palnadu/contracts';
import {
  dispatchQuotationWhatsAppEstimate,
  findQuotationById,
  getQuotationMetrics,
  listQuotations,
  updatePendingQuotationItems,
  updateQuotationStatus,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';

export interface AdminQuotationsRouteOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

const IdParamSchema = z.object({ id: z.string().uuid() }).strict();

function readErrorCode(err: unknown): string | undefined {
  return typeof err === 'object' && err !== null && 'code' in err
    ? (err as { code?: string }).code
    : undefined;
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
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.QUOTATIONS_MANAGE),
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
        params: IdParamSchema,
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

  app.patch(
    '/quotations/:id/status',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: AdminQuotationStatusUpdateSchema,
        response: {
          409: ApiErrorResponseSchema,
          200: AdminQuotationDetailSchema,
          400: ApiErrorResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const updated = await updateQuotationStatus(
          database.db,
          request.shop!.id,
          request.params.id,
          request.body.status,
        );
        if (!updated) {
          return reply
            .status(404)
            .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation request not found', request.id));
        }
        return AdminQuotationDetailSchema.parse(updated);
      } catch (err: unknown) {
        const code = readErrorCode(err);
        if (code === 'INVALID_QUOTATION_TRANSITION' || code === 'QUOTATION_CONFLICT') {
          const msg = err instanceof Error ? err.message : 'Quotation conflict';
          return reply.status(409).send(errorResponse(code, msg, request.id));
        }
        throw err;
      }
    },
  );

  app.post(
    '/quotations/:id/retry-delivery',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        response: {
          200: AdminQuotationDetailSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const quotation = await findQuotationById(database.db, shopId, request.params.id);
      if (!quotation) {
        return reply
          .status(404)
          .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation request not found', request.id));
      }
      await dispatchQuotationWhatsAppEstimate(database.db, shopId, request.params.id);
      const updated = await findQuotationById(database.db, shopId, request.params.id);
      if (!updated) {
        return reply
          .status(404)
          .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation request not found', request.id));
      }
      return reply.send(AdminQuotationDetailSchema.parse(updated));
    },
  );

  app.patch(
    '/quotations/:id/items',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: AdminQuotationItemsResolveSchema,
        response: {
          200: AdminQuotationDetailSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const updated = await updatePendingQuotationItems(
          database.db,
          request.shop!.id,
          request.params.id,
          request.body,
        );
        if (!updated) {
          return reply
            .status(404)
            .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation request not found', request.id));
        }
        return AdminQuotationDetailSchema.parse(updated);
      } catch (err: unknown) {
        const code = readErrorCode(err);
        const msg = err instanceof Error ? err.message : 'Unable to update quotation items';
        if (code === 'QUOTATION_ITEM_NOT_FOUND') {
          return reply.status(404).send(errorResponse(code, msg, request.id));
        }
        if (code === 'INVALID_PRICING')
          return reply.status(400).send(errorResponse(code, msg, request.id));
        if (code === 'QUOTED_PRICE_IMMUTABLE' || code === 'INVALID_QUOTATION_TRANSITION') {
          return reply.status(409).send(errorResponse(code, msg, request.id));
        }
        throw err;
      }
    },
  );
};
