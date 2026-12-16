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
import { requireShopContext } from '../auth/shop-context.guards.js';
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
    requireShopContext(database),
  ];
  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_READ),
    requireShopContext(database),
  ];

  async function rejectInvalidVariant(
    shopId: string,
    productId: string,
    variantId: string,
    requestId: string,
  ) {
    const check = await validateVariantBelongsToProduct(database.db, shopId, productId, variantId);
    if (check === 'not_found') {
      return {
        status: 404 as const,
        body: errorResponse('VARIANT_NOT_FOUND', 'Variant not found', requestId),
      };
    }
    if (check === 'mismatch') {
      return {
        status: 400 as const,
        body: errorResponse(
          'VARIANT_MISMATCH',
          'Variant does not belong to this product',
          requestId,
        ),
      };
    }
    return null;
  }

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
      const shopId = request.shop!.id;
      const { productId } = request.params;
      const data = request.body;

      if (!(await findProductById(database.db, shopId, productId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }

      if (data.variantId) {
        const err = await rejectInvalidVariant(shopId, productId, data.variantId, request.id);
        if (err) return reply.status(err.status).send(err.body);
      }

      try {
        const created = await database.db.transaction((tx) =>
          createProductImage(tx, shopId, productId, data),
        );
        bumpCatalogueRevision(shopId, request.log);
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
      const shopId = request.shop!.id;
      const { productId } = request.params;
      if (!(await findProductById(database.db, shopId, productId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }

      const items = await listProductImages(database.db, shopId, productId);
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
      const shopId = request.shop!.id;
      const { productId, id } = request.params;
      const data = request.body;

      const existing = await findProductImageById(database.db, shopId, productId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('IMAGE_NOT_FOUND', 'Image not found', request.id));

      if (data.variantId) {
        const err = await rejectInvalidVariant(shopId, productId, data.variantId, request.id);
        if (err) return reply.status(err.status).send(err.body);
      }

      const updated = await database.db.transaction((tx) =>
        updateProductImage(tx, shopId, productId, id, data),
      );
      bumpCatalogueRevision(shopId, request.log);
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
      const shopId = request.shop!.id;
      const { productId, id } = request.params;
      const existing = await findProductImageById(database.db, shopId, productId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('IMAGE_NOT_FOUND', 'Image not found', request.id));

      try {
        await database.db.transaction((tx) => deleteProductImage(tx, shopId, productId, id));
        bumpCatalogueRevision(shopId, request.log);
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
