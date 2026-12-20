import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  AdminQuotationDetailSchema,
  AdminQuotationItemsResolveSchema,
  AdminQuotationStatusUpdateSchema,
  ApiErrorResponseSchema,
  PERMISSION_GROUPS,
} from '@palnadu/contracts';
import {
  dispatchQuotationWhatsAppEstimate,
  findQuotationById,
  updatePendingQuotationItems,
  updateQuotationStatus,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';

export const QuotationIdParamSchema = z.object({ id: z.string().uuid() }).strict();

function readErrorCode(err: unknown): string | undefined {
  return typeof err === 'object' && err !== null && 'code' in err
    ? (err as { code?: string }).code
    : undefined;
}

export const adminQuotationActionRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.QUOTATIONS_MANAGE),
    requireShopContext(database),
  ];

  app.patch(
    '/quotations/:id/status',
    {
      preHandler: adminManage,
      schema: {
        params: QuotationIdParamSchema,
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
        params: QuotationIdParamSchema,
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
