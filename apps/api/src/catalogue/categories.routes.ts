import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminCategoryCreateSchema,
  AdminCategoryUpdateSchema,
  ApiErrorResponseSchema,
  CategoryResponseSchema,
  ShopEnabledCategoriesResponseSchema,
  ShopEnabledCategoriesUpdateSchema,
} from '@palnadu/contracts';
import {
  assertNoCategoryCycle,
  createCategory,
  findCategoryById,
  findCategoryByNormalizedNameOrSlug,
  listShopEnabledCategories,
  replaceShopEnabledCategories,
  updateCategory,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { categoryReadDeleteRoutes } from './categories-read.routes.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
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
  const { adminManage, adminRead } = buildCatalogueGuards(database);

  app.get(
    '/categories/enabled',
    {
      preHandler: adminRead,
      schema: { response: { 200: ShopEnabledCategoriesResponseSchema } },
    },
    async (request) => {
      const result = await listShopEnabledCategories(database.db, request.shop!.id);
      return ShopEnabledCategoriesResponseSchema.parse({
        isConfigured: result.isConfigured,
        categoryIds: result.categoryIds,
        categories: result.categories.map(formatAdminCategory),
      });
    },
  );

  app.put(
    '/categories/enabled',
    {
      preHandler: adminManage,
      schema: {
        body: ShopEnabledCategoriesUpdateSchema,
        response: { 200: ShopEnabledCategoriesResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      try {
        const result = await database.db.transaction((tx) =>
          replaceShopEnabledCategories(tx, shopId, request.body.categoryIds),
        );
        bumpCatalogueRevision(shopId, request.log);
        return ShopEnabledCategoriesResponseSchema.parse({
          isConfigured: result.isConfigured,
          categoryIds: result.categoryIds,
          categories: result.categories.map(formatAdminCategory),
        });
      } catch (err: unknown) {
        if ((err as { code?: string }).code === 'CATEGORY_NOT_FOUND') {
          return reply
            .status(404)
            .send(errorResponse('CATEGORY_NOT_FOUND', (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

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
      const { name, slug, parentId, description, imageUrl, displayOrder, status } = request.body;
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
      const created = await createCategory(database.db, shopId, {
        name,
        slug,
        parentId,
        description,
        imageUrl,
        displayOrder,
        status,
      });
      bumpCatalogueRevision(shopId, request.log);
      return reply.status(201).send(formatAdminCategory(created));
    },
  );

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
      const { name, slug, parentId, description, imageUrl, displayOrder, status } = request.body;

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
            const codeStatus = errWithCode.code === 'PARENT_NOT_FOUND' ? 404 : 400;
            return reply
              .status(codeStatus)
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

        const updated = await updateCategory(tx, shopId, id, {
          name,
          slug,
          parentId,
          description,
          imageUrl,
          displayOrder,
          status,
        });
        bumpCatalogueRevision(shopId, request.log);
        return formatAdminCategory(updated!);
      });
    },
  );

  await rawApp.register(categoryReadDeleteRoutes, { database });
};
