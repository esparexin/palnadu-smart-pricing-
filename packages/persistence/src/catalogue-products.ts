import { and, count, eq, sql } from 'drizzle-orm';
import { omitUndefined, type ProductRole } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { findProductById } from './catalogue-product-queries.js';
import { assertProductReferencesInShop, validateImageCount } from './catalogue-product-refs.js';
import {
  productCategories,
  productCompatibleModels,
  productImages,
  products,
  productVariants,
} from './schema.js';

export { fetchProductDetail, findProductById, listProducts } from './catalogue-product-queries.js';

export interface ProductVariantItemInput {
  sku?: string | null;
  model?: string | null;
  mpn?: string | null;
  barcode?: string | null;
  gtin?: string | null;
  options?: Record<string, unknown>;
  mrpPaise?: number | null;
  offerPricePaise?: number | null;
  discountType?: 'none' | 'fixed' | 'percentage' | null;
  discountValue?: number | null;
}

export interface ProductImageItemInput {
  url: string;
  altText?: string;
  sortOrder?: number;
  isPrimary?: boolean;
  rightsStatus?: 'manual_upload' | 'verified_commercial';
}

export interface ProductInputPayload {
  name: string;
  slug: string;
  brandId?: string | null;
  categoryIds?: string[];
  templateId?: string | null;
  productRole?: ProductRole;
  model?: string | null;
  modelId?: string | null;
  mpn?: string | null;
  barcode?: string | null;
  gtin?: string | null;
  compatibleModelIds?: string[];
  description?: string | null;
  unit?: string;
  unitId?: string | null;
  specifications?: Record<string, unknown>;
  specReviewRequired?: boolean;
  status?: 'draft' | 'published' | 'archived';
  mrpPaise?: number;
  offerPricePaise?: number;
  discountType?: 'none' | 'fixed' | 'percentage';
  discountValue?: number;
  variants?: ProductVariantItemInput[];
  images?: ProductImageItemInput[];
}

export async function createProduct(db: DbExecutor, shopId: string, input: ProductInputPayload) {
  const {
    brandId,
    categoryIds,
    templateId,
    modelId,
    unitId,
    compatibleModelIds,
    variants,
    images,
    ...data
  } = input;
  await assertProductReferencesInShop(db, shopId, {
    brandId,
    categoryIds,
    templateId,
    modelId,
    unitId,
    compatibleModelIds,
  });
  validateImageCount(images?.length ?? 0, data.status === 'published');

  const [created] = await db
    .insert(products)
    .values({
      ...omitUndefined(data),
      name: data.name,
      shopId,
      brandId: brandId ?? null,
      templateId: templateId ?? null,
      modelId: modelId ?? null,
      unitId: unitId ?? null,
      slug: data.slug.trim().toLowerCase(),
    })
    .returning();

  if (categoryIds?.length) {
    await db
      .insert(productCategories)
      .values(categoryIds.map((categoryId) => ({ productId: created.id, categoryId })));
  }
  if (compatibleModelIds?.length) {
    const uniqueCompat = Array.from(new Set(compatibleModelIds));
    await db
      .insert(productCompatibleModels)
      .values(uniqueCompat.map((compatId) => ({ productId: created.id, modelId: compatId })));
  }
  if (variants?.length) {
    await db
      .insert(productVariants)
      .values(variants.map((v) => ({ ...v, shopId, productId: created.id })));
  }
  if (images?.length) {
    await db.insert(productImages).values(images.map((img) => ({ ...img, productId: created.id })));
  }
  return created;
}

export async function findProductByNormalizedSlug(
  db: DbExecutor,
  shopId: string,
  slug: string,
  excludeId?: string,
) {
  const normalized = slug.trim().toLowerCase();
  const baseConditions = [
    eq(products.shopId, shopId),
    eq(sql`lower(btrim(${products.slug}))`, normalized),
  ];
  if (excludeId) baseConditions.push(sql`${products.id} <> ${excludeId}`);

  const rows = await db
    .select({ id: products.id })
    .from(products)
    .where(and(...baseConditions))
    .limit(1);
  return rows[0] ?? null;
}

export async function updateProduct(
  db: DbExecutor,
  shopId: string,
  id: string,
  input: Partial<ProductInputPayload>,
) {
  const { categoryIds, brandId, templateId, modelId, unitId, compatibleModelIds, slug, ...data } =
    input;
  const existing = await findProductById(db, shopId, id);
  if (!existing) return null;
  await assertProductReferencesInShop(db, shopId, {
    brandId,
    categoryIds,
    templateId,
    modelId,
    unitId,
    compatibleModelIds,
  });

  if (data.status === 'published') {
    await db.execute(
      sql`SELECT id, status FROM products WHERE id = ${id} AND shop_id = ${shopId} FOR UPDATE`,
    );
    const [imgResult] = await db
      .select({ count: count() })
      .from(productImages)
      .where(eq(productImages.productId, id));
    validateImageCount(Number(imgResult?.count ?? 0), true);
  }

  if (categoryIds !== undefined) {
    await db.delete(productCategories).where(eq(productCategories.productId, id));
    if (categoryIds.length > 0) {
      await db
        .insert(productCategories)
        .values(categoryIds.map((categoryId) => ({ productId: id, categoryId })));
    }
  }
  if (compatibleModelIds !== undefined) {
    await db.delete(productCompatibleModels).where(eq(productCompatibleModels.productId, id));
    if (compatibleModelIds.length > 0) {
      const uniqueCompat = Array.from(new Set(compatibleModelIds));
      await db
        .insert(productCompatibleModels)
        .values(uniqueCompat.map((compatId) => ({ productId: id, modelId: compatId })));
    }
  }

  const [updated] = await db
    .update(products)
    .set({
      ...omitUndefined(data),
      ...(slug ? { slug: slug.trim().toLowerCase() } : {}),
      ...(brandId !== undefined ? { brandId } : {}),
      ...(templateId !== undefined ? { templateId } : {}),
      ...(modelId !== undefined ? { modelId } : {}),
      ...(unitId !== undefined ? { unitId } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(products.id, id), eq(products.shopId, shopId)))
    .returning();

  return updated ?? null;
}

export async function deleteProduct(db: DbExecutor, shopId: string, id: string) {
  const existing = await findProductById(db, shopId, id);
  if (!existing) return false;

  await db.delete(productCategories).where(eq(productCategories.productId, id));
  await db.delete(productImages).where(eq(productImages.productId, id));
  await db.delete(productVariants).where(eq(productVariants.productId, id));
  const deleted = await db
    .delete(products)
    .where(and(eq(products.id, id), eq(products.shopId, shopId)))
    .returning({ id: products.id });
  return deleted.length > 0;
}
