import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminProductDetailResponseSchema,
  AdminProductListResponseSchema,
  ApiErrorResponseSchema,
  ProductListQuerySchema,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  deleteProduct,
  fetchProductDetail,
  findProductById,
  listProducts,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import { IdParamSchema, toProductDetailDto, toProductListItemDto } from './catalogue.helpers.js';

export const productReadDeleteRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminManage, adminRead } = buildCatalogueGuards(database);

  // GET /api/v1/admin/products
  app.get(
    '/products',
    {
      preHandler: adminRead,
      schema: {
        querystring: ProductListQuerySchema,
        response: { 200: AdminProductListResponseSchema },
      },
    },
    async (request) => {
      const { items, total } = await listProducts(database.db, request.shop!.id, request.query);
      return AdminProductListResponseSchema.parse({
        items: items.map(toProductListItemDto),
        total,
      });
    },
  );

  // GET /api/v1/admin/products/:id
  app.get(
    '/products/:id',
    {
      preHandler: adminRead,
      schema: {
        params: IdParamSchema,
        response: { 200: AdminProductDetailResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const detail = await fetchProductDetail(database.db, request.shop!.id, request.params.id);
      if (!detail) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }
      return toProductDetailDto(detail);
    },
  );

  // DELETE /api/v1/admin/products/:id
  app.delete(
    '/products/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        response: { 200: SuccessResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const existing = await findProductById(database.db, shopId, request.params.id);
      if (!existing) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }
      await database.db.transaction((tx) => deleteProduct(tx, shopId, request.params.id));
      bumpCatalogueRevision(shopId, request.log);
      return { success: true as const };
    },
  );
};
