import type { FastifyPluginAsync } from 'fastify';
import { IdParamSchema, ImageResponseSchema, PERMISSION_GROUPS } from '@palnadu/contracts';
import { z } from 'zod';
import {
  createProductImage,
  findProductById,
  findProductImageById,
  updateProductImage,
  type DatabaseClient,
  type StoragePort,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { toImageDto } from '../catalogue/catalogue-formatters.js';
import { bumpCatalogueRevision } from '../catalogue/catalogue-revision.js';
import { processUploadedImagePart, readMultipartStringField } from './media-upload.helpers.js';

export interface MediaProductUploadOptions {
  database: DatabaseClient;
  storage: StoragePort;
}

const ProductImageParamSchema = z.object({ id: z.string().uuid(), imageId: z.string().uuid() });

export const mediaProductUploadRoutes: FastifyPluginAsync<MediaProductUploadOptions> = async (
  rawApp,
  { database, storage },
) => {
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
    requireShopContext(database),
  ];

  // POST /api/v1/admin/products/:id/images/upload (Upload and bind to product)
  rawApp.post(
    '/products/:id/images/upload',
    { preHandler: adminManage },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const paramsResult = IdParamSchema.safeParse(request.params);
      if (!paramsResult.success) {
        return reply
          .status(400)
          .send(errorResponse('BAD_REQUEST', 'Invalid product ID', request.id));
      }
      const productId = paramsResult.data.id;
      if (!(await findProductById(database.db, shopId, productId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }

      try {
        const { part, uploadResult } = await processUploadedImagePart(
          request,
          storage,
          `shops/${shopId}/products/${productId}`,
        );
        const altText = readMultipartStringField(part.fields, 'altText') ?? '';
        const isPrimary = readMultipartStringField(part.fields, 'isPrimary') === 'true';
        const variantRaw = readMultipartStringField(part.fields, 'variantId');
        const variantId = variantRaw && variantRaw.length > 0 ? variantRaw : null;

        const created = await createProductImage(database.db, shopId, productId, {
          url: uploadResult.url,
          altText,
          isPrimary,
          variantId,
          rightsStatus: 'manual_upload',
        });
        bumpCatalogueRevision(shopId, request.log);
        return reply.status(201).send(ImageResponseSchema.parse(toImageDto(created)));
      } catch (err: unknown) {
        const ec = (err as { code?: string })?.code;
        if (ec === 'IMAGE_LIMIT_EXCEEDED') {
          return reply
            .status(400)
            .send(errorResponse('IMAGE_LIMIT_EXCEEDED', (err as Error).message, request.id));
        }
        const message = err instanceof Error ? err.message : 'Image upload failed';
        return reply.status(400).send(errorResponse('IMAGE_UPLOAD_ERROR', message, request.id));
      }
    },
  );

  // POST /api/v1/admin/products/:id/images/:imageId/replace (Replace image binary)
  rawApp.post(
    '/products/:id/images/:imageId/replace',
    { preHandler: adminManage },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const paramsResult = ProductImageParamSchema.safeParse(request.params);
      if (!paramsResult.success) {
        return reply
          .status(400)
          .send(errorResponse('BAD_REQUEST', 'Invalid parameters', request.id));
      }
      const { id: productId, imageId } = paramsResult.data;
      if (!(await findProductImageById(database.db, shopId, productId, imageId))) {
        return reply
          .status(404)
          .send(errorResponse('IMAGE_NOT_FOUND', 'Image not found', request.id));
      }

      try {
        const { part, uploadResult } = await processUploadedImagePart(
          request,
          storage,
          `shops/${shopId}/products/${productId}`,
        );
        const altText = readMultipartStringField(part.fields, 'altText');
        const updated = await updateProductImage(database.db, shopId, productId, imageId, {
          url: uploadResult.url,
          ...(altText !== undefined ? { altText } : {}),
        });
        if (!updated) {
          return reply
            .status(404)
            .send(errorResponse('IMAGE_NOT_FOUND', 'Image not found', request.id));
        }
        bumpCatalogueRevision(shopId, request.log);
        return reply.status(200).send(ImageResponseSchema.parse(toImageDto(updated)));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Image replacement failed';
        return reply.status(400).send(errorResponse('IMAGE_REPLACE_ERROR', message, request.id));
      }
    },
  );
};
