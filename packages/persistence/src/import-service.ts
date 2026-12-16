import {
  ProductImportRowInputSchema,
  ProductImportUpdateSchema,
  slugify,
  type ImportMode,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { parseCsv } from './csv.js';
import { createImportBatch, insertImportRows } from './catalogue-import-export.js';
import { normalizeRow } from './import-template.js';
import { loadCatalogue, matchTarget, type Catalogue } from './import-targets.js';
import { describeChanges, problem, validatePrices, type PlannedRow } from './import-validation.js';

function parseRow(raw: Record<string, string>, index: number, mode: ImportMode): PlannedRow {
  const schema = mode === 'create_only' ? ProductImportRowInputSchema : ProductImportUpdateSchema;
  const result = schema.safeParse(normalizeRow(raw));
  const row: PlannedRow = { raw, rowNumber: index + 2, data: {}, errors: [], changes: [] };
  if (!result.success) {
    for (const issue of result.error.issues) problem(row, issue.path.join('.'), issue.message);
    return row;
  }
  row.data = result.data;
  if (mode === 'create_only') {
    const data = row.data;
    if (data.productId || data.variantId)
      problem(row, 'productId', 'Create Only cannot accept existing IDs');
    if (data.rowType === 'variant')
      problem(
        row,
        'rowType',
        'Create Only creates products. Use the product editor to add a variant.',
      );
    data.slug ??= slugify(data.name!);
    if (!data.slug) problem(row, 'slug', 'Supply a valid product slug');
  }
  return row;
}

function checkCreate(row: PlannedRow, catalogue: Catalogue) {
  const { sku, slug } = row.data;
  if (sku && catalogue.skus.has(sku.toLowerCase())) problem(row, 'sku', 'SKU already exists');
  if (slug && catalogue.bySlug.has(slug)) problem(row, 'slug', 'Product slug already exists');
}

function checkDuplicates(rows: PlannedRow[]) {
  const seen = new Map<string, PlannedRow>();
  function check(row: PlannedRow, key: string, field: string) {
    const first = seen.get(key);
    if (first) {
      const message = `Duplicate ${field} in rows ${first.rowNumber} and ${row.rowNumber}`;
      problem(row, field, message);
      if (!first.errors.length) problem(first, field, message);
    } else seen.set(key, row);
  }
  for (const row of rows) {
    if (row.target) check(row, row.target.variant?.id ?? row.target.product.id, 'target');
    else if (!row.errors.length) {
      if (row.data.sku) check(row, 'sku:' + row.data.sku.toLowerCase(), 'SKU');
      if (row.data.slug) check(row, 'slug:' + row.data.slug, 'slug');
    }
  }
}

export async function planImport(
  db: DbExecutor,
  shopId: string,
  raw: Record<string, string>[],
  mode: ImportMode,
  lock = false,
) {
  const rows = raw.map((r, i) => parseRow(r, i, mode));
  const catalogue = await loadCatalogue(
    db,
    shopId,
    rows.map((r) => r.data),
    lock,
  );
  for (const row of rows) {
    if (row.errors.length) continue;
    try {
      if (mode === 'create_only') checkCreate(row, catalogue);
      else row.target = matchTarget(row.data, catalogue);
      describeChanges(row);
    } catch (err) {
      problem(row, 'target', err instanceof Error ? err.message : 'Invalid target');
    }
  }
  checkDuplicates(rows);
  validatePrices(rows);
  return rows;
}

export function previewIdentity(row: PlannedRow) {
  return {
    productId: row.target?.product.id ?? null,
    variantId: row.target?.variant?.id ?? null,
    revision: row.target?.fingerprint ?? null,
  };
}

export async function validateAndPreviewImport(
  db: DbExecutor,
  shopId: string,
  params: {
    csvContent: string;
    mode: ImportMode;
    fileName?: string | null;
    creatorId?: string | null;
    idempotencyKey?: string | null;
  },
) {
  const { rows: raw } = parseCsv(params.csvContent);
  if (!raw.length) throw new Error('CSV file contains no data rows');
  const rows = await planImport(db, shopId, raw, params.mode);
  const invalidRows = rows.filter((r) => r.errors.length).length;
  const counts = { totalRows: rows.length, validRows: rows.length - invalidRows, invalidRows };
  const batch = await createImportBatch(db, shopId, {
    ...counts,
    creatorId: params.creatorId,
    mode: params.mode,
    templateVersion: 'v2',
    fileName: params.fileName,
    idempotencyKey: params.idempotencyKey,
  });
  await insertImportRows(
    db,
    rows.map((row) => ({
      batchId: batch.id,
      rowNumber: row.rowNumber,
      productId: row.target?.product.id,
      rawData: { _source: row.raw, _normalized: row.data, _identity: previewIdentity(row) },
      status: row.errors.length ? 'invalid' : 'valid',
      errors: row.errors.length ? row.errors : null,
    })),
  );
  return {
    batchId: batch.id,
    mode: params.mode,
    ...counts,
    errors: rows.flatMap((r) => r.errors),
    previewRows: rows.map((row) => ({
      rowNumber: row.rowNumber,
      status: row.errors.length ? 'invalid' : 'valid',
      data: row.data,
      productId: row.target?.product.id,
      variantId: row.target?.variant?.id,
      changes: row.changes,
      errors: row.errors,
    })),
  };
}
