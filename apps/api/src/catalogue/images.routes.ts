import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminImageCreateSchema,
  AdminImageUpdateSchema,
  ApiErrorResponseSchema,
  ImageResponseSchema,
} from '@palnadu/contracts';
import {
  createProductImage,
  findProductById,
  findProductImageById,
  updateProductImage,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import {
  ProductIdParamSchema,
  toImageDto,
  VariantIdParamSchema as ImageIdParamSchema,
} from './catalogue.helpers.js';
import { imageReadDeleteRoutes, rejectInvalidImageVariant } from './images-read.routes.js';

export interface CatalogueRouteOptions {
  database: DatabaseClient;
}

export const imagesRoutes: FastifyPluginAsync<CatalogueRouteOptions> = async (rawApp, options) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminManage } = buildCatalogueGuards(database);

  app.post(
    '/products/:productId/images',
    {
      preHandler: adminManage,
      schema: {
        params: ProductIdParamSchema,
        body: AdminImageCreateSchema,
        response: {
          201: ImageResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId } = request.params;
      const data = request.body;

      if (!(await findProductById(database.db, shopId, productId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }

      if (data.variantId) {
        const err = await rejectInvalidImageVariant(
          database.db,
          shopId,
          productId,
          data.variantId,
          request.id,
        );
        if (err) return reply.status(err.status).send(err.body);
      }

      try {
        const created = await database.db.transaction((tx) =>
          createProductImage(tx, shopId, productId, data),
        );
        bumpCatalogueRevision(shopId, request.log);
        return reply.status(201).send(ImageResponseSchema.parse(toImageDto(created)));
      } catch (err: unknown) {
        const errWithCode = err as { code?: string; message?: string };
        if (errWithCode.code === 'IMAGE_LIMIT_EXCEEDED') {
          return reply
            .status(400)
            .send(
              errorResponse(
                'IMAGE_LIMIT_EXCEEDED',
                errWithCode.message || 'Image limit exceeded',
                request.id,
              ),
            );
        }
        throw err;
      }
    },
  );

  app.patch(
    '/products/:productId/images/:id',
    {
      preHandler: adminManage,
      schema: {
        params: ImageIdParamSchema,
        body: AdminImageUpdateSchema,
        response: {
          200: ImageResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId, id } = request.params;
      const data = request.body;

      const existing = await findProductImageById(database.db, shopId, productId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('IMAGE_NOT_FOUND', 'Image not found', request.id));

      if (data.variantId) {
        const err = await rejectInvalidImageVariant(
          database.db,
          shopId,
          productId,
          data.variantId,
          request.id,
        );
        if (err) return reply.status(err.status).send(err.body);
      }

      const updated = await database.db.transaction((tx) =>
        updateProductImage(tx, shopId, productId, id, data),
      );
      bumpCatalogueRevision(shopId, request.log);
      return ImageResponseSchema.parse(toImageDto(updated!));
    },
  );

  await rawApp.register(imageReadDeleteRoutes, { database });
};
