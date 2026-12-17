import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  CategoryTemplateAssignSchema,
  FormTemplateDtoSchema,
  FormTemplateDuplicateSchema,
  PERMISSION_GROUPS,
  ProductFormQuerySchema,
  ResolvedProductFormSchema,
} from '@palnadu/contracts';
import {
  assignTemplateToCategories,
  duplicateFormTemplate,
  resolveProductForm,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { mapTemplatePersistenceError } from './form-templates.routes.js';
import { IdParamSchema } from './master-data.helpers.js';

function parseCategoryIdsQuery(raw?: string | string[]): string[] {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : [raw];
  return items
    .flatMap((v) => v.split(','))
    .map((v) => v.trim())
    .filter(Boolean);
}

export const formTemplateActionsRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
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

  app.post(
    '/templates/:id/duplicate',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: FormTemplateDuplicateSchema,
        response: {
          201: FormTemplateDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const copy = await duplicateFormTemplate(
          database.db,
          request.shop!.id,
          request.params.id,
          request.body,
        );
        if (!copy) {
          return reply
            .status(404)
            .send(errorResponse('TEMPLATE_NOT_FOUND', 'Source template not found', request.id));
        }
        return reply.status(201).send(FormTemplateDtoSchema.parse(copy));
      } catch (err) {
        const mapped = mapTemplatePersistenceError(err, request.id);
        if (mapped) return reply.status(mapped.status).send(mapped.body);
        throw err;
      }
    },
  );

  app.put(
    '/templates/:id/categories',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: CategoryTemplateAssignSchema,
        response: {
          200: FormTemplateDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const updated = await assignTemplateToCategories(
          database.db,
          request.shop!.id,
          request.params.id,
          request.body.categoryIds,
        );
        if (!updated) {
          return reply
            .status(404)
            .send(errorResponse('TEMPLATE_NOT_FOUND', 'Template not found', request.id));
        }
        return FormTemplateDtoSchema.parse(updated);
      } catch (err) {
        const mapped = mapTemplatePersistenceError(err, request.id);
        if (mapped) return reply.status(mapped.status).send(mapped.body);
        throw err;
      }
    },
  );

  app.get(
    '/product-form',
    {
      preHandler: adminRead,
      schema: {
        querystring: ProductFormQuerySchema,
        response: { 200: ResolvedProductFormSchema },
      },
    },
    async (request) => {
      const categoryIds = parseCategoryIdsQuery(request.query.categoryIds);
      const resolved = await resolveProductForm(database.db, request.shop!.id, {
        categoryIds,
        templateId: request.query.templateId ?? null,
      });
      return ResolvedProductFormSchema.parse(resolved);
    },
  );
};
