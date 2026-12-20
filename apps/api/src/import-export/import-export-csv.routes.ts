import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ExportProductsQuerySchema,
  ImportBatchResponseSchema,
  PERMISSION_GROUPS,
  hasAnyPermission,
} from '@palnadu/contracts';
import {
  exportBatchErrorsCsv,
  exportProductsToCsv,
  getImportBatchById,
  getImportTemplateCsv,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';

export const BatchIdParamSchema = z.object({ batchId: z.string().uuid() }).strict();

export function toImportBatchDto(b: Awaited<ReturnType<typeof getImportBatchById>> & object) {
  return ImportBatchResponseSchema.parse({
    id: b.id,
    templateVersion: b.templateVersion,
    mode: b.mode,
    status: b.status,
    fileName: b.fileName,
    totalRows: b.totalRows,
    validRows: b.validRows,
    invalidRows: b.invalidRows,
    appliedRows: b.appliedRows,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  });
}

export const importExportCsvRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_READ),
    requireShopContext(database),
  ];

  app.get('/imports/template', { preHandler: adminRead }, async (_req, reply) => {
    const csv = getImportTemplateCsv();
    return reply
      .header('content-type', 'text/csv; charset=utf-8')
      .header('content-disposition', 'attachment; filename="product-import-template-v2.csv"')
      .send(csv);
  });

  app.get(
    '/imports/batches/:batchId/errors/export',
    {
      preHandler: adminRead,
      schema: { params: BatchIdParamSchema },
    },
    async (req, reply) => {
      const shopId = req.shop!.id;
      const batch = await getImportBatchById(database.db, shopId, req.params.batchId);
      if (!batch) {
        return reply.status(404).send(errorResponse('NOT_FOUND', 'Import batch not found', req.id));
      }
      const csv = await exportBatchErrorsCsv(database.db, shopId, req.params.batchId);
      return reply
        .header('content-type', 'text/csv; charset=utf-8')
        .header(
          'content-disposition',
          `attachment; filename="import-errors-${req.params.batchId}.csv"`,
        )
        .send(csv);
    },
  );

  app.post(
    '/exports/products',
    {
      preHandler: adminRead,
      schema: { body: ExportProductsQuerySchema.default({ includePricing: false }) },
    },
    async (req, reply) => {
      if (
        req.body.includePricing &&
        !hasAnyPermission(req.admin?.permissions, PERMISSION_GROUPS.PRICING_EXPORT)
      ) {
        return reply
          .status(403)
          .send(
            errorResponse(
              'FORBIDDEN',
              'Missing required permission: pricing:manage, catalogue:manage, or admin:manage',
              req.id,
            ),
          );
      }
      const csv = await exportProductsToCsv(database.db, req.shop!.id, req.body);
      return reply
        .header('content-type', 'text/csv; charset=utf-8')
        .header('content-disposition', 'attachment; filename="products-export.csv"')
        .send(csv);
    },
  );
};
