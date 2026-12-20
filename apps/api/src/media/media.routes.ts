import type { FastifyPluginAsync } from 'fastify';
import multipart from '@fastify/multipart';
import { MediaUploadResponseSchema, PERMISSION_GROUPS } from '@palnadu/contracts';
import { createStorageAdapter, type DatabaseClient, type StoragePort } from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { mediaProductUploadRoutes } from './media-product-upload.routes.js';
import { MissingMediaFileError, processUploadedImagePart } from './media-upload.helpers.js';

export interface MediaRouteOptions {
  database: DatabaseClient;
  storage?: StoragePort;
}

export const mediaRoutes: FastifyPluginAsync<MediaRouteOptions> = async (rawApp, options) => {
  const { database, storage = createStorageAdapter() } = options;

  await rawApp.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
      files: 1,
    },
  });

  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
    requireShopContext(database),
  ];

  // POST /api/v1/admin/media/upload (Standalone binary image upload)
  rawApp.post('/media/upload', { preHandler: adminManage }, async (request, reply) => {
    try {
      const { optimized, uploadResult } = await processUploadedImagePart(
        request,
        storage,
        `shops/${request.shop!.id}/products`,
      );
      return reply.status(201).send(
        MediaUploadResponseSchema.parse({
          url: uploadResult.url,
          key: uploadResult.key,
          size: uploadResult.size,
          width: optimized.width,
          height: optimized.height,
          contentType: optimized.contentType,
        }),
      );
    } catch (err: unknown) {
      if (err instanceof MissingMediaFileError) {
        return reply.status(400).send(errorResponse('BAD_REQUEST', err.message, request.id));
      }
      const message = err instanceof Error ? err.message : 'Image processing failed';
      return reply.status(400).send(errorResponse('IMAGE_UPLOAD_ERROR', message, request.id));
    }
  });

  await rawApp.register(mediaProductUploadRoutes, { database, storage });
};
