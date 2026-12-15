import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  AdminQuotationDetailSchema,
  AdminQuotationListQuerySchema,
  AdminQuotationListResponseSchema,
  AdminQuotationStatusUpdateSchema,
  ApiErrorResponseSchema,
  QuotationMetricsResponseSchema,
} from '@palnadu/contracts';
import {
  dispatchIssuedQuotationEmail,
  dispatchQuotationWhatsAppEstimate,
  findQuotationById,
  getQuotationMetrics,
  listQuotations,
  updateQuotationStatus,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';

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
  const { config, database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission('quotations:read', 'quotations:manage', 'admin:manage'),
  ];
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission('quotations:manage', 'admin:manage'),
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
    async (request) => listQuotations(database.db, request.query),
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
    async () => getQuotationMetrics(database.db),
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
      const quotation = await findQuotationById(database.db, request.params.id);
      if (!quotation) {
        return reply
          .status(404)
          .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation request not found', request.id));
      }
      return quotation;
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
          request.params.id,
          request.body.status,
        );
        if (!updated) {
          return reply
            .status(404)
            .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation request not found', request.id));
        }
        if (updated.status === 'issued') {
          try {
            await dispatchIssuedQuotationEmail(database.db, updated.id, {
              emailConfig: config.email,
              publicAppUrl: config.publicAppUrl,
            });
            return (await findQuotationById(database.db, updated.id)) ?? updated;
          } catch (emailErr) {
            request.log.error(emailErr, 'Failed to dispatch issued quotation email');
          }
        }
        return updated;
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
      const quotation = await findQuotationById(database.db, request.params.id);
      if (!quotation) {
        return reply
          .status(404)
          .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation request not found', request.id));
      }
      await dispatchQuotationWhatsAppEstimate(database.db, request.params.id);
      const updated = await findQuotationById(database.db, request.params.id);
      return reply.send(updated!);
    },
  );
};
