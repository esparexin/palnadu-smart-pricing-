import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { bumpCatalogueRevision } from '../catalogue/catalogue-revision.js';
import {
  ApiErrorResponseSchema,
  ImportBatchDetailResponseSchema,
  ImportBatchResponseSchema,
  ImportConfirmResponseSchema,
  ImportPreviewRequestSchema,
  ImportPreviewResponseSchema,
  PERMISSION_GROUPS,
} from '@palnadu/contracts';
import {
  commitImportBatch,
  getImportBatchById,
  getImportRowsByBatchId,
  listImportBatches,
  validateAndPreviewImport,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import {
  BatchIdParamSchema,
  importExportCsvRoutes,
  toImportBatchDto,
} from './import-export-csv.routes.js';

export interface ImportExportRouteOptions {
  database: DatabaseClient;
}

const BatchListQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict();

export const importExportRoutes: FastifyPluginAsync<ImportExportRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();

  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_READ),
    requireShopContext(database),
  ];
  const adminWrite = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
    requireShopContext(database),
  ];

  app.post(
    '/imports/preview',
    {
      preHandler: adminWrite,
      schema: {
        body: ImportPreviewRequestSchema,
        response: {
          200: ImportPreviewResponseSchema,
          400: ApiErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      try {
        const result = await validateAndPreviewImport(database.db, req.shop!.id, {
          ...req.body,
          creatorId: req.admin?.id ?? null,
        });
        return reply.status(200).send(ImportPreviewResponseSchema.parse(result));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Import failed';
        return reply.status(400).send(errorResponse('IMPORT_ERROR', msg, req.id));
      }
    },
  );

  app.post(
    '/imports/:batchId/confirm',
    {
      preHandler: adminWrite,
      schema: {
        params: BatchIdParamSchema,
        response: {
          200: ImportConfirmResponseSchema,
          400: ApiErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const shopId = req.shop!.id;
      try {
        const result = await commitImportBatch(database.db, shopId, req.params.batchId);
        if (result.appliedRows > 0) bumpCatalogueRevision(shopId, req.log);
        return reply.status(200).send(ImportConfirmResponseSchema.parse(result));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Commit failed';
        return reply.status(400).send(errorResponse('COMMIT_ERROR', msg, req.id));
      }
    },
  );

  app.get(
    '/imports/batches',
    {
      preHandler: adminRead,
      schema: {
        querystring: BatchListQuerySchema,
        response: { 200: z.array(ImportBatchResponseSchema) },
      },
    },
    async (req, reply) => {
      const batches = await listImportBatches(
        database.db,
        req.shop!.id,
        req.query.limit,
        req.query.offset,
      );
      return reply.status(200).send(batches.map(toImportBatchDto));
    },
  );

  app.get(
    '/imports/batches/:batchId',
    {
      preHandler: adminRead,
      schema: {
        params: BatchIdParamSchema,
        response: {
          200: ImportBatchDetailResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const shopId = req.shop!.id;
      const batch = await getImportBatchById(database.db, shopId, req.params.batchId);
      if (!batch) {
        return reply.status(404).send(errorResponse('NOT_FOUND', 'Import batch not found', req.id));
      }
      const rows = await getImportRowsByBatchId(database.db, shopId, batch.id);
      const errors = rows.flatMap((r) => (Array.isArray(r.errors) ? r.errors : []));
      return reply
        .status(200)
        .send(ImportBatchDetailResponseSchema.parse({ ...toImportBatchDto(batch), errors }));
    },
  );

  await rawApp.register(importExportCsvRoutes, { database });
};
