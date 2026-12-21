import { and, count, eq, ilike, or, sql } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { findBrandById } from './catalogue-brands.js';
import { scopedReadFilter } from './master-data.helpers.js';
import { getProductEffectivePricing } from './pricing.js';
import {
  categories,
  productCategories,
  productCompatibleModels,
  productImages,
  productRelationships,
  products,
  productVariants,
} from './schema.js';

export async function findProductById(db: DbExecutor, shopId: string, id: string) {
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.id, id), eq(products.shopId, shopId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listProducts(
  db: DbExecutor,
  shopId: string,
  params: {
    q?: string;
    brandId?: string;
    categoryId?: string;
    status?: 'draft' | 'published' | 'archived';
    productRole?: 'main_product' | 'accessory' | 'component' | 'spare_part' | 'consumable';
    limit?: number;
    offset?: number;
  },
) {
  const { limit = 50, offset = 0, q, brandId, categoryId, status, productRole } = params;
  const conditions = [eq(products.shopId, shopId)];

  if (q) {
    const term = `%${q.trim()}%`;
    const search = or(
      ilike(products.name, term),
      ilike(products.slug, term),
      ilike(products.model, term),
      ilike(products.mpn, term),
      ilike(products.barcode, term),
      ilike(products.gtin, term),
    );
    if (search) conditions.push(search);
  }
  if (brandId) conditions.push(eq(products.brandId, brandId));
  if (status) conditions.push(eq(products.status, status));
  if (productRole) conditions.push(eq(products.productRole, productRole));
  if (categoryId) {
    conditions.push(
      sql`${products.id} IN (
        SELECT pc.product_id FROM product_categories pc
        INNER JOIN categories c ON c.id = pc.category_id
        WHERE pc.category_id = ${categoryId} AND (c.shop_id = ${shopId} OR c.scope = 'global')
      )`,
    );
  }

  const filter = and(...conditions);
  const [items, totalResult] = await Promise.all([
    db
      .select()
      .from(products)
      .where(filter)
      .limit(limit)
      .offset(offset)
      .orderBy(products.createdAt),
    db.select({ count: count() }).from(products).where(filter),
  ]);

  return { items, total: totalResult[0]?.count ?? 0 };
}

export async function fetchProductDetail(db: DbExecutor, shopId: string, productId: string) {
  const product = await findProductById(db, shopId, productId);
  if (!product) return null;

  const [brandRow, catRows, variantRows, imageRows, relRows, compatRows, effectivePricing] =
    await Promise.all([
      product.brandId ? findBrandById(db, shopId, product.brandId) : Promise.resolve(null),
      db
        .select({ category: categories })
        .from(productCategories)
        .innerJoin(categories, eq(productCategories.categoryId, categories.id))
        .where(
          and(
            eq(productCategories.productId, productId),
            scopedReadFilter(categories.shopId, categories.scope, shopId),
          ),
        ),
      db
        .select()
        .from(productVariants)
        .where(and(eq(productVariants.productId, productId), eq(productVariants.shopId, shopId)))
        .orderBy(productVariants.createdAt),
      db
        .select()
        .from(productImages)
        .where(eq(productImages.productId, productId))
        .orderBy(productImages.sortOrder),
      db
        .select()
        .from(productRelationships)
        .where(eq(productRelationships.sourceProductId, productId))
        .orderBy(productRelationships.createdAt),
      db
        .select({ modelId: productCompatibleModels.modelId })
        .from(productCompatibleModels)
        .where(eq(productCompatibleModels.productId, productId)),
      getProductEffectivePricing(db, { productId }),
    ]);

  return {
    ...product,
    compatibleModelIds: compatRows.map((c) => c.modelId),
    brand: brandRow,
    categories: catRows.map((r) => r.category),
    variants: variantRows,
    images: imageRows,
    relationships: relRows,
    effectivePricing: effectivePricing!,
  };
}
