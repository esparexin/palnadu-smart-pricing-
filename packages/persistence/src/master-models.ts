import { and, count, eq, ilike, or, sql } from 'drizzle-orm';
import { omitUndefined } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { masterModels } from './master-data.schema.js';
import { brands, categories } from './catalogue-classification.schema.js';
import { products } from './catalogue.schema.js';
import { persistenceError, scopedReadFilter } from './master-data.helpers.js';

async function assertModelLinksAllowed(
  db: DbExecutor,
  shopId: string | null,
  brandId?: string | null,
  categoryId?: string | null,
) {
  if (brandId) {
    const scopeCheck = shopId
      ? scopedReadFilter(brands.shopId, brands.scope, shopId)
      : eq(brands.scope, 'global');
    const [b] = await db
      .select({ id: brands.id })
      .from(brands)
      .where(and(eq(brands.id, brandId), scopeCheck))
      .limit(1);
    if (!b) throw persistenceError('BRAND_NOT_FOUND', 'Referenced brand does not exist');
  }
  if (categoryId) {
    const scopeCheck = shopId
      ? scopedReadFilter(categories.shopId, categories.scope, shopId)
      : eq(categories.scope, 'global');
    const [c] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(eq(categories.id, categoryId), scopeCheck))
      .limit(1);
    if (!c) throw persistenceError('CATEGORY_NOT_FOUND', 'Referenced category does not exist');
  }
}

export async function createMasterModel(
  db: DbExecutor,
  shopId: string | null,
  input: {
    brandId?: string | null;
    categoryId?: string | null;
    name: string;
    slug: string;
    modelNumber?: string | null;
    mpn?: string | null;
    barcode?: string | null;
    gtin?: string | null;
  },
) {
  await assertModelLinksAllowed(db, shopId, input.brandId, input.categoryId);
  const scope = shopId ? 'shop' : 'global';
  const visibility = shopId ? 'private' : 'approved_global';
  const [created] = await db
    .insert(masterModels)
    .values({
      shopId,
      scope,
      visibility,
      brandId: input.brandId ?? null,
      categoryId: input.categoryId ?? null,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      modelNumber: input.modelNumber?.trim() || null,
      mpn: input.mpn?.trim() || null,
      barcode: input.barcode?.trim() || null,
      gtin: input.gtin?.trim() || null,
    })
    .returning();
  return created;
}

export async function findMasterModelById(db: DbExecutor, shopId: string, id: string) {
  const rows = await db
    .select()
    .from(masterModels)
    .where(
      and(
        eq(masterModels.id, id),
        scopedReadFilter(masterModels.shopId, masterModels.scope, shopId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function findMasterModelBySlug(
  db: DbExecutor,
  shopId: string | null,
  slug: string,
  excludeId?: string,
) {
  const normSlug = slug.trim().toLowerCase();
  const conditions = [
    shopId ? eq(masterModels.shopId, shopId) : eq(masterModels.scope, 'global'),
    eq(sql`lower(btrim(${masterModels.slug}))`, normSlug),
  ];
  if (excludeId) conditions.push(sql`${masterModels.id} <> ${excludeId}`);
  const rows = await db
    .select({ id: masterModels.id })
    .from(masterModels)
    .where(and(...conditions))
    .limit(1);
  return rows[0] ?? null;
}

export async function listMasterModels(
  db: DbExecutor,
  shopId: string,
  params: {
    q?: string;
    scope?: 'all' | 'global' | 'shop';
    brandId?: string;
    categoryId?: string;
    limit?: number;
    offset?: number;
  },
) {
  const { q, scope = 'all', brandId, categoryId, limit = 50, offset = 0 } = params;
  const conditions = [scopedReadFilter(masterModels.shopId, masterModels.scope, shopId, scope)];
  if (brandId) conditions.push(eq(masterModels.brandId, brandId));
  if (categoryId) conditions.push(eq(masterModels.categoryId, categoryId));
  if (q) {
    const term = `%${q.trim()}%`;
    conditions.push(or(ilike(masterModels.name, term), ilike(masterModels.modelNumber, term))!);
  }
  const filter = and(...conditions);
  const [items, totalResult] = await Promise.all([
    db
      .select()
      .from(masterModels)
      .where(filter)
      .limit(limit)
      .offset(offset)
      .orderBy(masterModels.name),
    db.select({ count: count() }).from(masterModels).where(filter),
  ]);
  return { items, total: totalResult[0]?.count ?? 0 };
}

function trimOptionalCode(val: string | null | undefined): string | null | undefined {
  if (val === undefined) return undefined;
  return val ? val.trim() || null : null;
}

export async function updateMasterModel(
  db: DbExecutor,
  shopId: string,
  id: string,
  input: {
    brandId?: string | null;
    categoryId?: string | null;
    name?: string;
    slug?: string;
    modelNumber?: string | null;
    mpn?: string | null;
    barcode?: string | null;
    gtin?: string | null;
  },
) {
  await assertModelLinksAllowed(db, shopId, input.brandId, input.categoryId);
  const patch = omitUndefined({
    brandId: input.brandId,
    categoryId: input.categoryId,
    name: input.name ? input.name.trim() : undefined,
    slug: input.slug ? input.slug.trim().toLowerCase() : undefined,
    modelNumber: trimOptionalCode(input.modelNumber),
    mpn: trimOptionalCode(input.mpn),
    barcode: trimOptionalCode(input.barcode),
    gtin: trimOptionalCode(input.gtin),
  });
  const [updated] = await db
    .update(masterModels)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(masterModels.id, id), eq(masterModels.shopId, shopId)))
    .returning();
  return updated ?? null;
}

export async function countProductsByModelId(db: DbExecutor, shopId: string, modelId: string) {
  const [result] = await db
    .select({ count: count() })
    .from(products)
    .where(and(eq(products.modelId, modelId), eq(products.shopId, shopId)));
  return result?.count ?? 0;
}

export async function deleteMasterModel(db: DbExecutor, shopId: string, id: string) {
  const deleted = await db
    .delete(masterModels)
    .where(and(eq(masterModels.id, id), eq(masterModels.shopId, shopId)))
    .returning({ id: masterModels.id });
  return deleted.length > 0;
}
