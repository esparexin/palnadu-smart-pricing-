import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  CategoryListQuerySchema,
  CategoryListResponseSchema,
  CategoryResponseSchema,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  deleteCategory,
  findCategoryById,
  inspectCategoryDependencies,
  listCategories,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import { formatAdminCategory, IdParamSchema } from './catalogue.helpers.js';

export const categoryReadDeleteRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminRead, adminManage } = buildCatalogueGuards(database);

  app.get(
    '/categories',
    {
      preHandler: adminRead,
      schema: {
        querystring: CategoryListQuerySchema,
        response: { 200: CategoryListResponseSchema },
      },
    },
    async (request) => {
      const { limit, offset, q, parentId, status, scope, enabledOnly } = request.query;
      const { items, total } = await listCategories(database.db, request.shop!.id, {
        limit,
        offset,
        q,
        parentId,
        status,
        scope,
        enabledOnly,
      });
      return CategoryListResponseSchema.parse({ items: items.map(formatAdminCategory), total });
    },
  );

  app.get(
    '/categories/:id',
    {
      preHandler: adminRead,
      schema: {
        params: IdParamSchema,
        response: { 200: CategoryResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const cat = await findCategoryById(database.db, request.shop!.id, request.params.id);
      if (!cat) {
        return reply
          .status(404)
          .send(errorResponse('CATEGORY_NOT_FOUND', 'Category not found', request.id));
      }
      return formatAdminCategory(cat);
    },
  );

  app.delete(
    '/categories/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        response: {
          200: SuccessResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { id } = request.params;
      const sendErr = (status: 404 | 409, code: string, msg: string) =>
        reply.status(status).send(errorResponse(code, msg, request.id));
      const existing = await findCategoryById(database.db, shopId, id);
      if (!existing || existing.shopId !== shopId) {
        return sendErr(404, 'CATEGORY_NOT_FOUND', 'Category not found');
      }
      const deps = await inspectCategoryDependencies(database.db, shopId, id);
      if (deps.subcategories > 0) {
        return sendErr(409, 'CATEGORY_HAS_CHILDREN', 'Cannot delete category with subcategories');
      }
      if (deps.products > 0) {
        return sendErr(409, 'CATEGORY_IN_USE', 'Cannot delete category with associated products');
      }
      if (deps.templateAssignments > 0 || deps.categoryAttributes > 0 || deps.masterModels > 0) {
        return sendErr(
          409,
          'CATEGORY_IN_USE',
          'Cannot delete category while templates, attributes, or master models reference it',
        );
      }

      await deleteCategory(database.db, shopId, id);
      bumpCatalogueRevision(shopId, request.log);
      return { success: true as const };
    },
  );
};
