import { isDeepStrictEqual } from 'node:util';
import { and, eq } from 'drizzle-orm';
import { ImportModeSchema } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { getImportRowsByBatchId, updateImportBatchStatus } from './catalogue-import-export.js';
import { createProduct, updateProduct } from './catalogue-products.js';
import { updateVariant } from './catalogue-variants.js';
import { importBatches, importRows, productImages } from './schema.js';
import { resolveBrand, resolveCategory } from './import-metadata.js';
import { planImport, previewIdentity } from './import-service.js';
import { prices, type PlannedRow } from './import-validation.js';

function imagesFor(row: PlannedRow) {
  return row.data.imageUrls?.map((url, sortOrder) => ({
    url,
    altText: `${row.data.name ?? row.target?.product.name} image ${sortOrder + 1}`,
    sortOrder,
    isPrimary: sortOrder === 0,
    rightsStatus: 'manual_upload' as const,
  }));
}

async function createRow(db: DbExecutor, shopId: string, row: PlannedRow) {
  const data = row.data;
  const brandId = await resolveBrand(db, shopId, data.brandName);
  const categoryId = await resolveCategory(db, shopId, data.categoryName);
  const product = await createProduct(db, shopId, {
    name: data.name!,
    slug: data.slug!,
    brandId,
    categoryIds: categoryId ? [categoryId] : [],
    productRole: data.productRole,
    model: data.model,
    mpn: data.mpn,
    barcode: data.barcode,
    gtin: data.gtin,
    description: data.description,
    status: data.status ?? 'draft',
    images: imagesFor(row),
    ...(data.sku
      ? {
          variants: [
            {
              sku: data.sku,
              model: data.model,
              mpn: data.mpn,
              barcode: data.barcode,
              gtin: data.gtin,
              ...prices(data),
            },
          ],
        }
      : prices(data)),
  });
  return product.id;
}

async function applyRow(db: DbExecutor, shopId: string, row: PlannedRow) {
  const { data, target, changes } = row;
  if (!target) return createRow(db, shopId, row);
  const id = target.product.id;
  if (!changes.length) return id;
  if (target.variant) {
    const updated = await updateVariant(db, shopId, id, target.variant.id, {
      ...prices(data),
      model: data.model,
      mpn: data.mpn,
      barcode: data.barcode,
      gtin: data.gtin,
    });
    if (!updated) throw new Error('Variant changed. Preview again.');
    return id;
  }
  const images = imagesFor(row);
  if (images) {
    await db.delete(productImages).where(eq(productImages.productId, id));
    await db.insert(productImages).values(images.map((img) => ({ ...img, productId: id })));
  }
  await updateProduct(db, shopId, id, {
    name: data.name,
    productRole: data.productRole,
    model: data.model,
    mpn: data.mpn,
    barcode: data.barcode,
    gtin: data.gtin,
    description: data.description,
    status: data.status,
    brandId: changes.includes('brandName')
      ? await resolveBrand(db, shopId, data.brandName)
      : undefined,
    ...prices(data),
  });
  return id;
}

async function commitLocked(db: DbExecutor, shopId: string, batchId: string) {
  const [batch] = await db
    .select()
    .from(importBatches)
    .where(and(eq(importBatches.id, batchId), eq(importBatches.shopId, shopId)))
    .for('update');
  if (!batch) throw new Error('Import batch not found');
  if (batch.status === 'completed')
    return {
      batchId,
      appliedRows: batch.appliedRows,
      skippedRows: batch.totalRows - batch.appliedRows,
      status: batch.status,
    };
  if (
    batch.templateVersion !== 'v2' ||
    batch.status !== 'previewing' ||
    batch.invalidRows ||
    !batch.totalRows
  )
    throw new Error('A fresh preview with every row valid is required');
  const stored = await getImportRowsByBatchId(db, shopId, batchId);
  if (stored.length !== batch.totalRows || stored.some((r) => r.status !== 'valid'))
    throw new Error('Incomplete preview. Preview again.');
  const snapshots = stored.map(
    (r) => r.rawData as { _source: Record<string, string>; _identity: unknown },
  );
  const rows = await planImport(
    db,
    shopId,
    snapshots.map((r) => r._source),
    ImportModeSchema.parse(batch.mode),
    true,
  );
  for (const [i, row] of rows.entries()) {
    if (row.errors.length || !isDeepStrictEqual(snapshots[i]._identity, previewIdentity(row)))
      throw new Error(`Row ${row.rowNumber} changed after preview. Preview again.`);
  }
  let appliedRows = 0;
  for (const [i, row] of rows.entries()) {
    const productId = await applyRow(db, shopId, row);
    const changed = row.changes.length > 0;
    if (changed) appliedRows++;
    await db
      .update(importRows)
      .set({ status: changed ? 'applied' : 'skipped', productId })
      .where(eq(importRows.id, stored[i].id));
  }
  const status = 'completed' as const;
  await updateImportBatchStatus(db, shopId, batchId, { status, appliedRows });
  return { batchId, appliedRows, skippedRows: rows.length - appliedRows, status };
}

export async function commitImportBatch(db: DbExecutor, shopId: string, batchId: string) {
  return db.transaction((tx) => commitLocked(tx, shopId, batchId));
}
