import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminProductCreateSchema,
  AdminProductDetailResponseSchema,
  AdminProductListResponseSchema,
  AdminProductUpdateSchema,
  ApiErrorResponseSchema,
  PERMISSION_GROUPS,
  ProductListQuerySchema,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  createProduct,
  deleteProduct,
  fetchProductDetail,
  findProductById,
  listProducts,
  updateProduct,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import { prepareProductCreate, prepareProductPatch } from './catalogue-specs.helpers.js';
import { IdParamSchema, toProductDetailDto, toProductListItemDto } from './catalogue.helpers.js';

export interface CatalogueRouteOptions {
  database: DatabaseClient;
}

export const productsRoutes: FastifyPluginAsync<CatalogueRouteOptions> = async (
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

  // POST /api/v1/admin/products
  app.post(
    '/products',
    {
      preHandler: adminManage,
      schema: {
        body: AdminProductCreateSchema,
        response: {
          201: AdminProductDetailResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const prep = await prepareProductCreate(database.db, shopId, request.body, request.id);
      if (prep.status !== 200) return reply.status(prep.status).send(prep.error);

      try {
        const created = await database.db.transaction((tx) =>
          createProduct(tx, shopId, { ...request.body, specifications: prep.cleanedSpecs }),
        );
        bumpCatalogueRevision(shopId, request.log);
        const detail = await fetchProductDetail(database.db, shopId, created.id);
        return reply.status(201).send(toProductDetailDto(detail!));
      } catch (err: unknown) {
        const ec = (err as { code?: string; message?: string }).code;
        if (ec === 'INSUFFICIENT_IMAGES' || ec === 'IMAGE_LIMIT_EXCEEDED') {
          return reply.status(400).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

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
      if (!detail)
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      return toProductDetailDto(detail);
    },
  );

  // PATCH /api/v1/admin/products/:id
  app.patch(
    '/products/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: AdminProductUpdateSchema,
        response: {
          200: AdminProductDetailResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { id } = request.params;
      const existing = await findProductById(database.db, shopId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));

      const prep = await prepareProductPatch(
        database.db,
        shopId,
        id,
        existing,
        request.body,
        request.id,
      );
      if (prep.status !== 200) return reply.status(prep.status).send(prep.error);

      try {
        await database.db.transaction((tx) =>
          updateProduct(tx, shopId, id, {
            ...request.body,
            ...(request.body.specifications !== undefined
              ? { specifications: prep.cleanedSpecs }
              : {}),
          }),
        );
        bumpCatalogueRevision(shopId, request.log);
        const detail = await fetchProductDetail(database.db, shopId, id);
        return toProductDetailDto(detail!);
      } catch (err: unknown) {
        const ec = (err as { code?: string; message?: string }).code;
        if (ec === 'INSUFFICIENT_IMAGES' || ec === 'IMAGE_LIMIT_EXCEEDED') {
          return reply.status(400).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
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
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      await database.db.transaction((tx) => deleteProduct(tx, shopId, request.params.id));
      bumpCatalogueRevision(shopId, request.log);
      return { success: true as const };
    },
  );
};
