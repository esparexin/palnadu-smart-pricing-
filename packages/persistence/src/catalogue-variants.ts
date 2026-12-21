import { and, eq, sql } from 'drizzle-orm';
import { omitUndefined } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { productVariants } from './schema.js';

export async function createVariant(
  db: DbExecutor,
  shopId: string,
  productId: string,
  input: {
    sku?: string | null;
    model?: string | null;
    mpn?: string | null;
    barcode?: string | null;
    gtin?: string | null;
    options?: Record<string, unknown>;
    mrpPaise?: number | null;
    offerPricePaise?: number | null;
    discountType?: string | null;
    discountValue?: number | null;
  },
) {
  const [created] = await db
    .insert(productVariants)
    .values({
      shopId,
      productId,
      sku: input.sku ? input.sku.trim() : null,
      model: input.model ?? null,
      mpn: input.mpn ?? null,
      barcode: input.barcode ?? null,
      gtin: input.gtin ?? null,
      options: input.options ?? {},
      mrpPaise: input.mrpPaise ?? null,
      offerPricePaise: input.offerPricePaise ?? null,
      discountType: input.discountType ?? null,
      discountValue: input.discountValue ?? null,
    })
    .returning();
  return created;
}

export async function findVariantById(
  db: DbExecutor,
  shopId: string,
  productId: string,
  id: string,
) {
  const rows = await db
    .select()
    .from(productVariants)
    .where(
      and(
        eq(productVariants.id, id),
        eq(productVariants.productId, productId),
        eq(productVariants.shopId, shopId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function findVariantByNormalizedSku(
  db: DbExecutor,
  shopId: string,
  sku: string,
  excludeId?: string,
) {
  const normalized = sku.trim().toLowerCase();
  const baseConditions = [
    eq(productVariants.shopId, shopId),
    eq(sql`lower(btrim(${productVariants.sku}))`, normalized),
  ];
  if (excludeId) baseConditions.push(sql`${productVariants.id} <> ${excludeId}`);

  const rows = await db
    .select({ id: productVariants.id })
    .from(productVariants)
    .where(and(...baseConditions))
    .limit(1);
  return rows[0] ?? null;
}

export async function listVariantsByProductId(db: DbExecutor, shopId: string, productId: string) {
  return db
    .select()
    .from(productVariants)
    .where(and(eq(productVariants.productId, productId), eq(productVariants.shopId, shopId)))
    .orderBy(productVariants.createdAt);
}

export async function updateVariant(
  db: DbExecutor,
  shopId: string,
  productId: string,
  id: string,
  input: {
    sku?: string | null;
    model?: string | null;
    mpn?: string | null;
    barcode?: string | null;
    gtin?: string | null;
    options?: Record<string, unknown>;
    mrpPaise?: number | null;
    offerPricePaise?: number | null;
    discountType?: string | null;
    discountValue?: number | null;
  },
) {
  const [updated] = await db
    .update(productVariants)
    .set({
      ...omitUndefined(input),
      ...(input.sku !== undefined ? { sku: input.sku ? input.sku.trim() : null } : {}),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(productVariants.id, id),
        eq(productVariants.productId, productId),
        eq(productVariants.shopId, shopId),
      ),
    )
    .returning();
  return updated ?? null;
}

export async function deleteVariant(db: DbExecutor, shopId: string, productId: string, id: string) {
  const deleted = await db
    .delete(productVariants)
    .where(
      and(
        eq(productVariants.id, id),
        eq(productVariants.productId, productId),
        eq(productVariants.shopId, shopId),
      ),
    )
    .returning({ id: productVariants.id });
  return deleted.length > 0;
}
