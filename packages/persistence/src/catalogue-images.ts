import { and, count, eq, ne, sql } from 'drizzle-orm';
import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { productImages, products, productVariants } from './schema.js';

export async function validateVariantBelongsToProduct(
  db: DbExecutor,
  shopId: string,
  productId: string,
  variantId: string,
): Promise<'valid' | 'not_found' | 'mismatch'> {
  const [variant] = await db
    .select({
      id: productVariants.id,
      productId: productVariants.productId,
      shopId: productVariants.shopId,
    })
    .from(productVariants)
    .where(eq(productVariants.id, variantId))
    .limit(1);

  if (!variant) return 'not_found';
  if (variant.shopId !== shopId || variant.productId !== productId) return 'mismatch';
  return 'valid';
}

export async function clearPrimaryImages(db: DbExecutor, productId: string, excludeId?: string) {
  const conditions = [eq(productImages.productId, productId), eq(productImages.isPrimary, true)];
  if (excludeId) {
    conditions.push(ne(productImages.id, excludeId));
  }

  await db
    .update(productImages)
    .set({ isPrimary: false })
    .where(and(...conditions));
}

export async function createProductImage(
  db: DbExecutor,
  shopId: string,
  productId: string,
  input: {
    url: string;
    altText?: string;
    sortOrder?: number;
    isPrimary?: boolean;
    rightsStatus?: 'manual_upload' | 'verified_commercial';
    variantId?: string | null;
  },
) {
  const locked = await db.execute(
    sql`SELECT id, status FROM products WHERE id = ${productId} AND shop_id = ${shopId} FOR UPDATE`,
  );
  if (locked.length === 0) {
    const error = new Error('Product not found') as Error & { code?: string };
    error.code = 'PRODUCT_NOT_FOUND';
    throw error;
  }

  const [countResult] = await db
    .select({ count: count() })
    .from(productImages)
    .where(eq(productImages.productId, productId));
  const currentCount = Number(countResult?.count ?? 0);

  if (currentCount >= PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT) {
    const error = new Error(
      `Product cannot have more than ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images`,
    ) as Error & { code?: string };
    error.code = 'IMAGE_LIMIT_EXCEEDED';
    throw error;
  }

  if (input.isPrimary) {
    await clearPrimaryImages(db, productId);
  }

  const [created] = await db
    .insert(productImages)
    .values({
      productId,
      url: input.url,
      altText: input.altText ?? '',
      sortOrder: input.sortOrder ?? 0,
      isPrimary: input.isPrimary ?? false,
      rightsStatus: input.rightsStatus ?? 'manual_upload',
      variantId: input.variantId ?? null,
    })
    .returning();
  return created;
}

export async function listProductImages(db: DbExecutor, shopId: string, productId: string) {
  const rows = await db
    .select({ image: productImages })
    .from(productImages)
    .innerJoin(products, eq(productImages.productId, products.id))
    .where(and(eq(productImages.productId, productId), eq(products.shopId, shopId)))
    .orderBy(productImages.sortOrder);
  return rows.map((r) => r.image);
}

export async function findProductImageById(
  db: DbExecutor,
  shopId: string,
  productId: string,
  id: string,
) {
  const rows = await db
    .select({ image: productImages })
    .from(productImages)
    .innerJoin(products, eq(productImages.productId, products.id))
    .where(
      and(
        eq(productImages.id, id),
        eq(productImages.productId, productId),
        eq(products.shopId, shopId),
      ),
    )
    .limit(1);
  return rows[0]?.image ?? null;
}

export async function updateProductImage(
  db: DbExecutor,
  shopId: string,
  productId: string,
  id: string,
  input: {
    url?: string;
    altText?: string;
    sortOrder?: number;
    isPrimary?: boolean;
    variantId?: string | null;
    rightsStatus?: 'manual_upload' | 'verified_commercial';
  },
) {
  const existing = await findProductImageById(db, shopId, productId, id);
  if (!existing) return null;

  if (input.isPrimary) {
    await clearPrimaryImages(db, productId, id);
  }

  const [updated] = await db
    .update(productImages)
    .set(input)
    .where(and(eq(productImages.id, id), eq(productImages.productId, productId)))
    .returning();
  return updated ?? null;
}

export async function deleteProductImage(
  db: DbExecutor,
  shopId: string,
  productId: string,
  id: string,
) {
  const locked = await db.execute(
    sql`SELECT status FROM products WHERE id = ${productId} AND shop_id = ${shopId} FOR UPDATE`,
  );
  if (locked.length === 0) return false;
  const product = locked[0] as { status?: string };

  const targetImage = await findProductImageById(db, shopId, productId, id);
  if (!targetImage) return false;

  const [countResult] = await db
    .select({ count: count() })
    .from(productImages)
    .where(eq(productImages.productId, productId));
  const currentCount = Number(countResult?.count ?? 0);

  if (product?.status === 'published' && currentCount <= PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED) {
    const error = new Error(
      `Published products must have at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} images`,
    ) as Error & { code?: string };
    error.code = 'INSUFFICIENT_IMAGES';
    throw error;
  }

  if (targetImage.isPrimary) {
    const [nextPrimary] = await db
      .select({ id: productImages.id })
      .from(productImages)
      .where(and(eq(productImages.productId, productId), sql`${productImages.id} <> ${id}`))
      .orderBy(productImages.sortOrder)
      .limit(1);
    if (nextPrimary) {
      await db
        .update(productImages)
        .set({ isPrimary: true })
        .where(eq(productImages.id, nextPrimary.id));
    }
  }

  const deleted = await db
    .delete(productImages)
    .where(and(eq(productImages.id, id), eq(productImages.productId, productId)))
    .returning({ id: productImages.id });
  return deleted.length > 0;
}
