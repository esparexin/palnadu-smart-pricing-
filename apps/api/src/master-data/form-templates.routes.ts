import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  FormTemplateCreateSchema,
  FormTemplateDtoSchema,
  FormTemplateListResponseSchema,
  FormTemplateUpdateSchema,
  MasterDataQuerySchema,
  PERMISSION_GROUPS,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  createFormTemplate,
  deleteFormTemplate,
  findFormTemplateById,
  findFormTemplateConflict,
  listFormTemplates,
  updateFormTemplate,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { IdParamSchema } from './master-data.helpers.js';

export function mapTemplatePersistenceError(err: unknown, requestId: string) {
  const ec = (err as { code?: string }).code;
  if (ec === 'ATTRIBUTE_NOT_FOUND' || ec === 'CATEGORY_NOT_FOUND' || ec === 'UNIT_NOT_FOUND') {
    return { status: 404 as const, body: errorResponse(ec, (err as Error).message, requestId) };
  }
  if (ec === 'DUPLICATE_TEMPLATE') {
    return { status: 409 as const, body: errorResponse(ec, (err as Error).message, requestId) };
  }
  return null;
}

export const formTemplatesRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_READ),
    requireShopContext(database),
  ];
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
    requireShopContext(database),
  ];

  app.get(
    '/templates',
    {
      preHandler: adminRead,
      schema: {
        querystring: MasterDataQuerySchema,
        response: { 200: FormTemplateListResponseSchema },
      },
    },
    async (request) => {
      const result = await listFormTemplates(database.db, request.shop!.id, request.query);
      return FormTemplateListResponseSchema.parse(result);
    },
  );

  app.get(
    '/templates/:id',
    {
      preHandler: adminRead,
      schema: {
        params: IdParamSchema,
        response: { 200: FormTemplateDtoSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const tpl = await findFormTemplateById(database.db, request.shop!.id, request.params.id);
      if (!tpl) {
        return reply
          .status(404)
          .send(errorResponse('TEMPLATE_NOT_FOUND', 'Form template not found', request.id));
      }
      return FormTemplateDtoSchema.parse(tpl);
    },
  );

  app.post(
    '/templates',
    {
      preHandler: adminManage,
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
      const shopId = request.shop!.id;
      if (await findFormTemplateConflict(database.db, shopId, request.body.slug)) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_TEMPLATE', 'Template slug already exists', request.id));
      }
      try {
        const created = await createFormTemplate(database.db, shopId, request.body);
        return reply.status(201).send(FormTemplateDtoSchema.parse(created));
      } catch (err) {
        const mapped = mapTemplatePersistenceError(err, request.id);
        if (mapped) return reply.status(mapped.status).send(mapped.body);
        throw err;
      }
    },
  );

  app.patch(
    '/templates/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: FormTemplateUpdateSchema,
        response: {
          200: FormTemplateDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const existing = await findFormTemplateById(database.db, shopId, request.params.id);
      if (!existing || existing.shopId !== shopId) {
        return reply
          .status(404)
          .send(
            errorResponse('TEMPLATE_NOT_FOUND', 'Editable shop template not found', request.id),
          );
      }
      if (
        request.body.slug &&
        (await findFormTemplateConflict(database.db, shopId, request.body.slug, existing.id))
      ) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_TEMPLATE', 'Template slug already exists', request.id));
      }
      try {
        const updated = await updateFormTemplate(database.db, shopId, existing.id, request.body);
        return updated
          ? FormTemplateDtoSchema.parse(updated)
          : reply
              .status(404)
              .send(errorResponse('TEMPLATE_NOT_FOUND', 'Template not found', request.id));
      } catch (err) {
        const mapped = mapTemplatePersistenceError(err, request.id);
        if (mapped) return reply.status(mapped.status).send(mapped.body);
        throw err;
      }
    },
  );

  app.delete(
    '/templates/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        response: { 200: SuccessResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const deleted = await deleteFormTemplate(database.db, request.shop!.id, request.params.id);
      return deleted
        ? { success: true as const }
        : reply
            .status(404)
            .send(
              errorResponse('TEMPLATE_NOT_FOUND', 'Editable shop template not found', request.id),
            );
    },
  );
};
