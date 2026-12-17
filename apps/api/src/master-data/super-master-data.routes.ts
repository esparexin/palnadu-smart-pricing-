import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  CANONICAL_PERMISSIONS,
  FormTemplateCreateSchema,
  FormTemplateDtoSchema,
  PendingShareListResponseSchema,
  SuperAdminReviewActionSchema,
  SuperAdminReviewResultSchema,
} from '@palnadu/contracts';
import {
  createFormTemplate,
  findFormTemplateConflict,
  listPendingSharedMasterRecords,
  reviewSharedMasterRecord,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { mapTemplatePersistenceError } from './form-templates.routes.js';
import { EntityShareParamSchema } from './master-data.helpers.js';

export const superMasterDataRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const superOnly = [
    requireAdminAuth(database),
    requireAdminPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE),
  ];

  app.get(
    '/pending',
    {
      preHandler: superOnly,
      schema: { response: { 200: PendingShareListResponseSchema } },
    },
    async () =>
      PendingShareListResponseSchema.parse({
        items: await listPendingSharedMasterRecords(database.db),
      }),
  );

  app.post(
    '/:entityType/:id/review',
    {
      preHandler: superOnly,
      schema: {
        params: EntityShareParamSchema,
        body: SuperAdminReviewActionSchema,
        response: {
          200: SuperAdminReviewResultSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const result = await reviewSharedMasterRecord(
          database.db,
          request.params.entityType,
          request.params.id,
          request.body,
        );
        if (!result) {
          return reply
            .status(404)
            .send(errorResponse('MASTER_DATA_NOT_FOUND', 'Shop record not found', request.id));
        }
        return SuperAdminReviewResultSchema.parse(result);
      } catch (err: unknown) {
        const ec = (err as { code?: string }).code;
        if (ec === 'CANONICAL_REQUIRED') {
          return reply.status(400).send(errorResponse(ec, (err as Error).message, request.id));
        }
        if (ec === 'CANONICAL_NOT_FOUND') {
          return reply.status(404).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.post(
    '/templates',
    {
      preHandler: superOnly,
      schema: {
        body: FormTemplateCreateSchema,
        response: {
          201: FormTemplateDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (await findFormTemplateConflict(database.db, null, request.body.slug)) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_TEMPLATE', 'Global template already exists', request.id));
      }
      try {
        const created = await createFormTemplate(database.db, null, request.body);
        return reply.status(201).send(FormTemplateDtoSchema.parse(created));
      } catch (err) {
        const mapped = mapTemplatePersistenceError(err, request.id);
        if (mapped) return reply.status(mapped.status).send(mapped.body);
        throw err;
      }
    },
  );
};
