import { and, count, eq, ilike, or, sql } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { scopedReadFilter } from './master-data.helpers.js';
import { brands, products } from './schema.js';

function normalizeAliases(aliases?: readonly string[]): string[] {
  if (!aliases?.length) return [];
  const seen = new Map<string, string>();
  for (const raw of aliases) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) seen.set(key, trimmed);
  }
  return Array.from(seen.values());
}

export async function createBrand(
  db: DbExecutor,
  shopId: string | null,
  input: { name: string; slug: string; aliases?: string[] },
) {
  const [created] = await db
    .insert(brands)
    .values({
      shopId,
      scope: shopId ? 'shop' : 'global',
      visibility: shopId ? 'private' : 'approved_global',
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      aliases: normalizeAliases(input.aliases),
    })
    .returning();
  return created;
}

export async function findBrandById(db: DbExecutor, shopId: string, id: string) {
  const rows = await db
    .select()
    .from(brands)
    .where(and(eq(brands.id, id), scopedReadFilter(brands.shopId, brands.scope, shopId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findBrandByNormalizedNameOrSlug(
  db: DbExecutor,
  shopId: string | null,
  name?: string,
  slug?: string,
  excludeId?: string,
) {
  const conditions = [];
  if (name) {
    conditions.push(eq(sql`lower(btrim(${brands.name}))`, name.trim().toLowerCase()));
  }
  if (slug) {
    conditions.push(eq(sql`lower(btrim(${brands.slug}))`, slug.trim().toLowerCase()));
  }
  if (conditions.length === 0) return null;

  const scopeOwner = shopId ? eq(brands.shopId, shopId) : eq(brands.scope, 'global');
  const baseConditions = [scopeOwner, or(...conditions)];
  if (excludeId) baseConditions.push(sql`${brands.id} <> ${excludeId}`);

  const rows = await db
    .select({ id: brands.id })
    .from(brands)
    .where(and(...baseConditions))
    .limit(1);
  return rows[0] ?? null;
}

export async function listBrands(
  db: DbExecutor,
  shopId: string,
  params: { q?: string; scope?: 'all' | 'global' | 'shop'; limit?: number; offset?: number },
) {
  const { limit = 50, offset = 0, q, scope = 'all' } = params;
  const conditions = [scopedReadFilter(brands.shopId, brands.scope, shopId, scope)];
  if (q) {
    const search = or(ilike(brands.name, `%${q.trim()}%`), ilike(brands.slug, `%${q.trim()}%`));
    if (search) conditions.push(search);
  }
  const filter = and(...conditions);

  const [items, totalResult] = await Promise.all([
    db.select().from(brands).where(filter).limit(limit).offset(offset).orderBy(brands.name),
    db.select({ count: count() }).from(brands).where(filter),
  ]);

  return { items, total: totalResult[0]?.count ?? 0 };
}

export async function updateBrand(
  db: DbExecutor,
  shopId: string,
  id: string,
  input: { name?: string; slug?: string; aliases?: string[] },
) {
  const [updated] = await db
    .update(brands)
    .set({
      ...(input.name ? { name: input.name.trim() } : {}),
      ...(input.slug ? { slug: input.slug.trim().toLowerCase() } : {}),
      ...(input.aliases !== undefined ? { aliases: normalizeAliases(input.aliases) } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(brands.id, id), eq(brands.shopId, shopId)))
    .returning();
  return updated ?? null;
}

export async function countProductsByBrandId(db: DbExecutor, shopId: string, brandId: string) {
  const [result] = await db
    .select({ count: count() })
    .from(products)
    .where(and(eq(products.brandId, brandId), eq(products.shopId, shopId)));
  return result?.count ?? 0;
}

export async function deleteBrand(db: DbExecutor, shopId: string, id: string) {
  const deleted = await db
    .delete(brands)
    .where(and(eq(brands.id, id), eq(brands.shopId, shopId)))
    .returning({ id: brands.id });
  return deleted.length > 0;
}
