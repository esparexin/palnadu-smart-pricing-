import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminCategoryCreateSchema,
  AdminCategoryUpdateSchema,
  ApiErrorResponseSchema,
  CategoryListQuerySchema,
  CategoryListResponseSchema,
  CategoryResponseSchema,
  PERMISSION_GROUPS,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  assertNoCategoryCycle,
  countCategoryProducts,
  countSubcategories,
  createCategory,
  deleteCategory,
  findCategoryById,
  findCategoryByNormalizedNameOrSlug,
  listCategories,
  updateCategory,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import { formatAdminCategory, IdParamSchema } from './catalogue.helpers.js';

export interface CatalogueRouteOptions {
  database: DatabaseClient;
}

export const categoriesRoutes: FastifyPluginAsync<CatalogueRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
    requireShopContext(database),
  ];
  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_READ),
    requireShopContext(database),
  ];

  // POST /api/v1/admin/categories
  app.post(
    '/categories',
    {
      preHandler: adminManage,
      schema: {
        body: AdminCategoryCreateSchema,
        response: {
          201: CategoryResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { name, slug, parentId } = request.body;
      if (parentId) {
        const parent = await findCategoryById(database.db, shopId, parentId);
        if (!parent) {
          return reply
            .status(404)
            .send(errorResponse('PARENT_NOT_FOUND', 'Parent category does not exist', request.id));
        }
      }
      const existing = await findCategoryByNormalizedNameOrSlug(database.db, shopId, name, slug);
      if (existing) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_CATEGORY', 'Category name or slug exists', request.id));
      }
      const created = await createCategory(database.db, shopId, { name, slug, parentId });
      bumpCatalogueRevision(shopId, request.log);
      return reply.status(201).send(formatAdminCategory(created));
    },
  );

  // GET /api/v1/admin/categories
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
      const { limit, offset, q, parentId } = request.query;
      const { items, total } = await listCategories(database.db, request.shop!.id, {
        limit,
        offset,
        q,
        parentId,
      });
      return CategoryListResponseSchema.parse({ items: items.map(formatAdminCategory), total });
    },
  );

  // GET /api/v1/admin/categories/:id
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

  // PATCH /api/v1/admin/categories/:id
  app.patch(
    '/categories/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: AdminCategoryUpdateSchema,
        response: {
          200: CategoryResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { id } = request.params;
      const { name, slug, parentId } = request.body;

      return database.db.transaction(async (tx) => {
        const existing = await findCategoryById(tx, shopId, id);
        if (!existing || existing.shopId !== shopId) {
          return reply
            .status(404)
            .send(errorResponse('CATEGORY_NOT_FOUND', 'Category not found', request.id));
        }

        if (parentId !== undefined && parentId !== null) {
          try {
            await assertNoCategoryCycle(tx, shopId, id, parentId);
          } catch (err: unknown) {
            const errWithCode = err as { code?: string; message?: string };
            const status = errWithCode.code === 'PARENT_NOT_FOUND' ? 404 : 400;
            return reply
              .status(status)
              .send(
                errorResponse(
                  errWithCode.code || 'CYCLE_DETECTED',
                  errWithCode.message || 'Cycle detected',
                  request.id,
                ),
              );
          }
        }

        if (name || slug) {
          const dup = await findCategoryByNormalizedNameOrSlug(tx, shopId, name, slug, id);
          if (dup) {
            return reply
              .status(409)
              .send(
                errorResponse('DUPLICATE_CATEGORY', 'Category name or slug exists', request.id),
              );
          }
        }

        const updated = await updateCategory(tx, shopId, id, { name, slug, parentId });
        bumpCatalogueRevision(shopId, request.log);
        return formatAdminCategory(updated!);
      });
    },
  );

  // DELETE /api/v1/admin/categories/:id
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
      if ((await countSubcategories(database.db, shopId, id)) > 0) {
        return sendErr(409, 'CATEGORY_HAS_CHILDREN', 'Cannot delete category with subcategories');
      }
      if ((await countCategoryProducts(database.db, shopId, id)) > 0) {
        return sendErr(409, 'CATEGORY_IN_USE', 'Cannot delete category with associated products');
      }

      await deleteCategory(database.db, shopId, id);
      bumpCatalogueRevision(shopId, request.log);
      return { success: true as const };
    },
  );
};
