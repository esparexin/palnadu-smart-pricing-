import { and, count, eq, ilike, or, sql } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { masterUnits } from './master-data.schema.js';
import { products } from './catalogue.schema.js';
import { scopedReadFilter } from './master-data.helpers.js';

export async function createMasterUnit(
  db: DbExecutor,
  shopId: string | null,
  input: { name: string; symbol: string; slug: string },
) {
  const scope = shopId ? 'shop' : 'global';
  const visibility = shopId ? 'private' : 'approved_global';
  const [created] = await db
    .insert(masterUnits)
    .values({
      shopId,
      scope,
      visibility,
      name: input.name.trim(),
      symbol: input.symbol.trim(),
      slug: input.slug.trim().toLowerCase(),
    })
    .returning();
  return created;
}

export async function findMasterUnitById(db: DbExecutor, shopId: string, id: string) {
  const rows = await db
    .select()
    .from(masterUnits)
    .where(
      and(eq(masterUnits.id, id), scopedReadFilter(masterUnits.shopId, masterUnits.scope, shopId)),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function findMasterUnitBySlug(
  db: DbExecutor,
  shopId: string | null,
  slug: string,
  excludeId?: string,
) {
  const normSlug = slug.trim().toLowerCase();
  const conditions = [
    shopId ? eq(masterUnits.shopId, shopId) : eq(masterUnits.scope, 'global'),
    eq(sql`lower(btrim(${masterUnits.slug}))`, normSlug),
  ];
  if (excludeId) conditions.push(sql`${masterUnits.id} <> ${excludeId}`);
  const rows = await db
    .select({ id: masterUnits.id })
    .from(masterUnits)
    .where(and(...conditions))
    .limit(1);
  return rows[0] ?? null;
}

export async function listMasterUnits(
  db: DbExecutor,
  shopId: string,
  params: { q?: string; scope?: 'all' | 'global' | 'shop'; limit?: number; offset?: number },
) {
  const { q, scope = 'all', limit = 50, offset = 0 } = params;
  const conditions = [scopedReadFilter(masterUnits.shopId, masterUnits.scope, shopId, scope)];
  if (q) {
    const term = `%${q.trim()}%`;
    conditions.push(or(ilike(masterUnits.name, term), ilike(masterUnits.symbol, term))!);
  }
  const filter = and(...conditions);
  const [items, totalResult] = await Promise.all([
    db
      .select()
      .from(masterUnits)
      .where(filter)
      .limit(limit)
      .offset(offset)
      .orderBy(masterUnits.name),
    db.select({ count: count() }).from(masterUnits).where(filter),
  ]);
  return { items, total: totalResult[0]?.count ?? 0 };
}

export async function updateMasterUnit(
  db: DbExecutor,
  shopId: string,
  id: string,
  input: { name?: string; symbol?: string; slug?: string },
) {
  const [updated] = await db
    .update(masterUnits)
    .set({
      ...(input.name ? { name: input.name.trim() } : {}),
      ...(input.symbol ? { symbol: input.symbol.trim() } : {}),
      ...(input.slug ? { slug: input.slug.trim().toLowerCase() } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(masterUnits.id, id), eq(masterUnits.shopId, shopId)))
    .returning();
  return updated ?? null;
}

export async function countProductsByUnitId(db: DbExecutor, shopId: string, unitId: string) {
  const [result] = await db
    .select({ count: count() })
    .from(products)
    .where(and(eq(products.unitId, unitId), eq(products.shopId, shopId)));
  return result?.count ?? 0;
}

export async function deleteMasterUnit(db: DbExecutor, shopId: string, id: string) {
  const deleted = await db
    .delete(masterUnits)
    .where(and(eq(masterUnits.id, id), eq(masterUnits.shopId, shopId)))
    .returning({ id: masterUnits.id });
  return deleted.length > 0;
}
