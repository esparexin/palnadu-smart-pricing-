import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminProductCreateSchema,
  AdminProductDetailResponseSchema,
  AdminProductUpdateSchema,
  ApiErrorResponseSchema,
} from '@palnadu/contracts';
import {
  createProduct,
  fetchProductDetail,
  findProductById,
  updateProduct,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import { prepareProductCreate, prepareProductPatch } from './catalogue-specs.helpers.js';
import {
  IdParamSchema,
  mapUniqueConstraintError,
  toProductDetailDto,
} from './catalogue.helpers.js';
import { productReadDeleteRoutes } from './products-read.routes.js';

export interface CatalogueRouteOptions {
  database: DatabaseClient;
}

export const productsRoutes: FastifyPluginAsync<CatalogueRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminManage } = buildCatalogueGuards(database);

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
        return reply
          .status(201)
          .send(AdminProductDetailResponseSchema.parse(toProductDetailDto(detail!)));
      } catch (err: unknown) {
        const conflict = mapUniqueConstraintError(err, request.id);
        if (conflict) return reply.status(409).send(conflict);
        const ec = (err as { code?: string; message?: string }).code;
        if (ec === 'INSUFFICIENT_IMAGES' || ec === 'IMAGE_LIMIT_EXCEEDED') {
          return reply.status(400).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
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
      if (!existing) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }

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
            ...(request.body.specifications !== undefined ||
            request.body.categoryIds !== undefined ||
            request.body.templateId !== undefined
              ? { specifications: prep.cleanedSpecs }
              : {}),
          }),
        );
        bumpCatalogueRevision(shopId, request.log);
        const detail = await fetchProductDetail(database.db, shopId, id);
        return AdminProductDetailResponseSchema.parse(toProductDetailDto(detail!));
      } catch (err: unknown) {
        const conflict = mapUniqueConstraintError(err, request.id);
        if (conflict) return reply.status(409).send(conflict);
        const ec = (err as { code?: string; message?: string }).code;
        if (ec === 'INSUFFICIENT_IMAGES' || ec === 'IMAGE_LIMIT_EXCEEDED') {
          return reply.status(400).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  await rawApp.register(productReadDeleteRoutes, { database });
};
