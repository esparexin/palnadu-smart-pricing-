import { and, count, eq, sql } from 'drizzle-orm';
import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { findBrandById } from './catalogue-brands.js';
import { findCategoryById } from './catalogue-categories.js';
import { findProductById } from './catalogue-product-queries.js';
import { productCategories, productImages, products, productVariants } from './schema.js';

export { fetchProductDetail, findProductById, listProducts } from './catalogue-product-queries.js';

export interface ProductVariantItemInput {
  sku?: string | null;
  model?: string | null;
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
  model?: string | null;
  description?: string | null;
  unit?: string;
  specifications?: Record<string, unknown>;
  status?: 'draft' | 'published' | 'archived';
  mrpPaise?: number;
  offerPricePaise?: number;
  discountType?: 'none' | 'fixed' | 'percentage';
  discountValue?: number;
  variants?: ProductVariantItemInput[];
  images?: ProductImageItemInput[];
}

function validateImageCount(count: number, isPublished: boolean) {
  if (isPublished) {
    if (
      count < PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED ||
      count > PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT
    ) {
      const err = new Error(
        `Published products must have between ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} and ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
      ) as Error & { code?: string };
      err.code = 'INSUFFICIENT_IMAGES';
      throw err;
    }
  } else if (count > PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT) {
    const err = new Error(
      `Product cannot have more than ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
    ) as Error & { code?: string };
    err.code = 'IMAGE_LIMIT_EXCEEDED';
    throw err;
  }
}

async function assertProductReferencesInShop(
  db: DbExecutor,
  shopId: string,
  brandId?: string | null,
  categoryIds?: string[],
) {
  if (brandId && !(await findBrandById(db, shopId, brandId))) {
    const err = new Error('Brand not found') as Error & { code?: string };
    err.code = 'BRAND_NOT_FOUND';
    throw err;
  }
  for (const catId of categoryIds ?? []) {
    if (!(await findCategoryById(db, shopId, catId))) {
      const err = new Error(`Category ${catId} not found`) as Error & { code?: string };
      err.code = 'CATEGORY_NOT_FOUND';
      throw err;
    }
  }
}

export async function createProduct(db: DbExecutor, shopId: string, input: ProductInputPayload) {
  const { brandId, categoryIds, variants, images, ...data } = input;
  await assertProductReferencesInShop(db, shopId, brandId, categoryIds);
  validateImageCount(images?.length ?? 0, data.status === 'published');

  const [created] = await db
    .insert(products)
    .values({
      ...data,
      shopId,
      brandId: brandId ?? null,
      slug: data.slug.trim().toLowerCase(),
    })
    .returning();

  if (categoryIds?.length) {
    await db
      .insert(productCategories)
      .values(categoryIds.map((categoryId) => ({ productId: created.id, categoryId })));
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
  const { categoryIds, brandId, slug, ...data } = input;
  const existing = await findProductById(db, shopId, id);
  if (!existing) return null;
  await assertProductReferencesInShop(db, shopId, brandId, categoryIds);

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

  const [updated] = await db
    .update(products)
    .set({
      ...data,
      ...(slug ? { slug: slug.trim().toLowerCase() } : {}),
      ...(brandId !== undefined ? { brandId } : {}),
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
