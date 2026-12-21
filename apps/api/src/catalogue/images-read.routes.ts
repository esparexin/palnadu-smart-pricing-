import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ApiErrorResponseSchema,
  ImageResponseSchema,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  deleteProductImage,
  findProductById,
  findProductImageById,
  listProductImages,
  validateVariantBelongsToProduct,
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

export async function rejectInvalidImageVariant(
  db: DatabaseClient['db'],
  shopId: string,
  productId: string,
  variantId: string,
  requestId: string,
) {
  const check = await validateVariantBelongsToProduct(db, shopId, productId, variantId);
  if (check === 'not_found') {
    return {
      status: 404 as const,
      body: errorResponse('VARIANT_NOT_FOUND', 'Variant not found', requestId),
    };
  }
  if (check === 'mismatch') {
    return {
      status: 400 as const,
      body: errorResponse('VARIANT_MISMATCH', 'Variant does not belong to this product', requestId),
    };
  }
  return null;
}

export const imageReadDeleteRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminRead, adminManage } = buildCatalogueGuards(database);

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
      return z.array(ImageResponseSchema).parse(items.map(toImageDto));
    },
  );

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
        return SuccessResponseSchema.parse({ success: true });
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
