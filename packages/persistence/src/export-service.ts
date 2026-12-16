import { and, eq, sql } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { stringifyCsv } from './csv.js';
import { getImportRowsByBatchId } from './catalogue-import-export.js';
import { brands, products, productVariants } from './schema.js';

export async function exportProductsToCsv(
  db: DbExecutor,
  shopId: string,
  options: {
    status?: 'draft' | 'published' | 'archived';
    brandId?: string;
    categoryId?: string;
    includePricing?: boolean;
  },
): Promise<string> {
  const conditions = [eq(products.shopId, shopId)];
  if (options.status) conditions.push(eq(products.status, options.status));
  if (options.brandId) conditions.push(eq(products.brandId, options.brandId));
  if (options.categoryId) {
    conditions.push(
      sql`${products.id} in (
        select pc.product_id from product_categories pc
        join categories c on pc.category_id = c.id
        where pc.category_id = ${options.categoryId} and c.shop_id = ${shopId}
      )`,
    );
  }

  const rows = await db
    .select({
      id: products.id,
      variantId: productVariants.id,
      baseMrp: products.mrpPaise,
      baseOffer: products.offerPricePaise,
      name: products.name,
      slug: products.slug,
      description: products.description,
      status: products.status,
      brandName: brands.name,
      sku: productVariants.sku,
      mrpPaise: productVariants.mrpPaise,
      offerPricePaise: productVariants.offerPricePaise,
    })
    .from(products)
    .leftJoin(brands, and(eq(products.brandId, brands.id), eq(brands.shopId, shopId)))
    .leftJoin(
      productVariants,
      and(eq(products.id, productVariants.productId), eq(productVariants.shopId, shopId)),
    )
    .where(and(...conditions))
    .orderBy(products.createdAt, products.id, productVariants.id);

  const headers = [
    'row_type',
    'product_id',
    'variant_id',
    'sku',
    'name',
    'slug',
    'brand_name',
    'description',
    'status',
  ];
  if (options.includePricing) headers.push('mrp_paise', 'selling_price_paise');

  const exportRows: Record<string, unknown>[] = [];
  let previous: string | undefined;
  for (const row of rows) {
    const identity = { product_id: row.id, name: row.name, slug: row.slug };
    if (previous !== row.id) {
      previous = row.id;
      exportRows.push({
        ...identity,
        row_type: 'product',
        brand_name: row.brandName,
        description: row.description,
        status: row.status,
        mrp_paise: row.baseMrp,
        selling_price_paise: row.baseOffer,
      });
    }
    if (row.variantId) {
      exportRows.push({
        ...identity,
        row_type: 'variant',
        variant_id: row.variantId,
        sku: row.sku,
        mrp_paise: row.mrpPaise,
        selling_price_paise: row.offerPricePaise,
      });
    }
  }

  return stringifyCsv(headers, exportRows);
}

export async function exportBatchErrorsCsv(
  db: DbExecutor,
  shopId: string,
  batchId: string,
): Promise<string> {
  const rows = await getImportRowsByBatchId(db, shopId, batchId);
  const invalidRows = rows.filter(
    (r: { status: string; errors: unknown }) =>
      r.status === 'invalid' || (Array.isArray(r.errors) && r.errors.length > 0),
  );

  const headers = ['row_number', 'sku', 'name', 'field', 'reason'];
  const exportRows: Record<string, unknown>[] = [];

  for (const r of invalidRows) {
    const raw = r.rawData as Record<string, unknown>;
    const norm = {
      ...((raw._source as Record<string, unknown>) ?? raw),
      ...(raw._normalized as Record<string, unknown>),
    };
    const sku = String(norm.sku ?? raw.sku ?? '');
    const name = String(norm.name ?? raw.name ?? '');
    const errors = (r.errors as { field?: string; reason?: string }[]) ?? [];

    if (errors.length === 0) {
      exportRows.push({
        row_number: r.rowNumber,
        sku,
        name,
        field: 'general',
        reason: 'Row invalid',
      });
    } else {
      for (const err of errors) {
        exportRows.push({
          row_number: r.rowNumber,
          sku,
          name,
          field: err.field ?? 'unknown',
          reason: err.reason ?? 'Unknown validation error',
        });
      }
    }
  }

  return stringifyCsv(headers, exportRows);
}
