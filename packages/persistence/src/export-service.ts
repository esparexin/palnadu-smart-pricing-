import { and, eq, inArray } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { buildDescendantCategoryFilterSql } from './category-hierarchy.js';
import { stringifyCsv } from './csv.js';
import { getImportRowsByBatchId } from './catalogue-import-export.js';
import { scopedReadFilter } from './master-data.helpers.js';
import { brands, categories, productCategories, products, productVariants } from './schema.js';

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
      buildDescendantCategoryFilterSql(shopId, eq(categories.id, options.categoryId), products.id),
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
      productRole: products.productRole,
      model: products.model,
      mpn: products.mpn,
      barcode: products.barcode,
      gtin: products.gtin,
      description: products.description,
      status: products.status,
      brandName: brands.name,
      sku: productVariants.sku,
      variantModel: productVariants.model,
      variantMpn: productVariants.mpn,
      variantBarcode: productVariants.barcode,
      variantGtin: productVariants.gtin,
      mrpPaise: productVariants.mrpPaise,
      offerPricePaise: productVariants.offerPricePaise,
    })
    .from(products)
    .leftJoin(
      brands,
      and(eq(products.brandId, brands.id), scopedReadFilter(brands.shopId, brands.scope, shopId)),
    )
    .leftJoin(
      productVariants,
      and(eq(products.id, productVariants.productId), eq(productVariants.shopId, shopId)),
    )
    .where(and(...conditions))
    .orderBy(products.createdAt, products.id, productVariants.id);

  const productIds = Array.from(new Set(rows.map((r) => r.id)));
  const categoryNameByProduct = new Map<string, string>();
  if (productIds.length > 0) {
    const catLinks = await db
      .select({
        productId: productCategories.productId,
        categoryName: categories.name,
      })
      .from(productCategories)
      .innerJoin(
        categories,
        and(
          eq(productCategories.categoryId, categories.id),
          scopedReadFilter(categories.shopId, categories.scope, shopId),
        ),
      )
      .where(inArray(productCategories.productId, productIds))
      .orderBy(categories.displayOrder, categories.name);

    for (const link of catLinks) {
      if (!categoryNameByProduct.has(link.productId)) {
        categoryNameByProduct.set(link.productId, link.categoryName);
      }
    }
  }

  const headers = [
    'row_type',
    'product_id',
    'variant_id',
    'sku',
    'name',
    'slug',
    'brand_name',
    'category_name',
    'product_role',
    'model',
    'mpn',
    'barcode',
    'gtin',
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
        product_role: row.productRole,
        brand_name: row.brandName,
        category_name: categoryNameByProduct.get(row.id) ?? '',
        model: row.model,
        mpn: row.mpn,
        barcode: row.barcode,
        gtin: row.gtin,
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
        model: row.variantModel,
        mpn: row.variantMpn,
        barcode: row.variantBarcode,
        gtin: row.variantGtin,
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
