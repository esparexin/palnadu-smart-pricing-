import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  AdminImageCreateSchema,
  AdminImageUpdateSchema,
  ApiErrorResponseSchema,
  ImageResponseSchema,
  PERMISSION_GROUPS,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  createProductImage,
  deleteProductImage,
  findProductById,
  findProductImageById,
  listProductImages,
  updateProductImage,
  validateVariantBelongsToProduct,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import {
  ProductIdParamSchema,
  toImageDto,
  VariantIdParamSchema as ImageIdParamSchema,
} from './catalogue.helpers.js';

export interface CatalogueRouteOptions {
  database: DatabaseClient;
}

export const imagesRoutes: FastifyPluginAsync<CatalogueRouteOptions> = async (rawApp, options) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
  ];
  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_READ),
  ];

  // POST /api/v1/admin/products/:productId/images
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
      const { productId } = request.params;
      const data = request.body;

      if (!(await findProductById(database.db, productId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }

      if (data.variantId) {
        const check = await validateVariantBelongsToProduct(database.db, productId, data.variantId);
        if (check === 'not_found') {
          return reply
            .status(404)
            .send(errorResponse('VARIANT_NOT_FOUND', 'Variant not found', request.id));
        }
        if (check === 'mismatch') {
          return reply
            .status(400)
            .send(
              errorResponse(
                'VARIANT_MISMATCH',
                'Variant does not belong to this product',
                request.id,
              ),
            );
        }
      }

      try {
        const created = await database.db.transaction((tx) =>
          createProductImage(tx, productId, data),
        );
        bumpCatalogueRevision(request.log);
        return reply.status(201).send(toImageDto(created));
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

  // GET /api/v1/admin/products/:productId/images
  app.get(
    '/products/:productId/images',
    {
      preHandler: adminRead,
      schema: {
        params: ProductIdParamSchema,
        response: { 200: z.array(ImageResponseSchema), 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const { productId } = request.params;
      if (!(await findProductById(database.db, productId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }

      const items = await listProductImages(database.db, productId);
      return items.map(toImageDto);
    },
  );

  // PATCH /api/v1/admin/products/:productId/images/:id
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
      const { productId, id } = request.params;
      const data = request.body;

      const existing = await findProductImageById(database.db, productId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('IMAGE_NOT_FOUND', 'Image not found', request.id));

      if (data.variantId) {
        const check = await validateVariantBelongsToProduct(database.db, productId, data.variantId);
        if (check === 'not_found') {
          return reply
            .status(404)
            .send(errorResponse('VARIANT_NOT_FOUND', 'Variant not found', request.id));
        }
        if (check === 'mismatch') {
          return reply
            .status(400)
            .send(
              errorResponse(
                'VARIANT_MISMATCH',
                'Variant does not belong to this product',
                request.id,
              ),
            );
        }
      }

      const updated = await database.db.transaction((tx) =>
        updateProductImage(tx, productId, id, data),
      );
      bumpCatalogueRevision(request.log);
      return toImageDto(updated!);
    },
  );

  // DELETE /api/v1/admin/products/:productId/images/:id
  app.delete(
    '/products/:productId/images/:id',
    {
      preHandler: adminManage,
      schema: {
        params: ImageIdParamSchema,
        response: {
          200: SuccessResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { productId, id } = request.params;
      const existing = await findProductImageById(database.db, productId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('IMAGE_NOT_FOUND', 'Image not found', request.id));

      try {
        await database.db.transaction((tx) => deleteProductImage(tx, productId, id));
        bumpCatalogueRevision(request.log);
        return { success: true as const };
      } catch (err: unknown) {
        const errWithCode = err as { code?: string; message?: string };
        if (errWithCode.code === 'INSUFFICIENT_IMAGES') {
          return reply
            .status(400)
            .send(
              errorResponse(
                'INSUFFICIENT_IMAGES',
                errWithCode.message || 'Insufficient images',
                request.id,
              ),
            );
        }
        throw err;
      }
    },
  );
};
