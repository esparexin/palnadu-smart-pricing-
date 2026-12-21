import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  ShopEnabledCategoriesResponseSchema,
  ShopEnabledCategoriesUpdateSchema,
} from '@palnadu/contracts';
import {
  listShopEnabledCategories,
  replaceShopEnabledCategories,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import { formatAdminCategory } from './catalogue.helpers.js';

export const categoriesEnabledRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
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
};
