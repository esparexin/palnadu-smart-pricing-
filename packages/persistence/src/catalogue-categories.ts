import { and, count, eq, ilike, or, sql } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { scopedReadFilter } from './master-data.helpers.js';
import { categories, productCategories } from './schema.js';

export async function createCategory(
  db: DbExecutor,
  shopId: string | null,
  input: { name: string; slug: string; parentId?: string | null },
) {
  if (input.parentId) {
    const parent = shopId
      ? await findCategoryById(db, shopId, input.parentId)
      : ((
          await db
            .select()
            .from(categories)
            .where(and(eq(categories.id, input.parentId), eq(categories.scope, 'global')))
            .limit(1)
        )[0] ?? null);
    if (!parent) {
      const err = new Error('Parent category does not exist') as Error & { code?: string };
      err.code = 'PARENT_NOT_FOUND';
      throw err;
    }
  }
  const [created] = await db
    .insert(categories)
    .values({
      shopId,
      scope: shopId ? 'shop' : 'global',
      visibility: shopId ? 'private' : 'approved_global',
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      parentId: input.parentId ?? null,
    })
    .returning();
  return created;
}

export async function findCategoryById(db: DbExecutor, shopId: string, id: string) {
  const rows = await db
    .select()
    .from(categories)
    .where(
      and(eq(categories.id, id), scopedReadFilter(categories.shopId, categories.scope, shopId)),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function findCategoryByNormalizedNameOrSlug(
  db: DbExecutor,
  shopId: string | null,
  name?: string,
  slug?: string,
  excludeId?: string,
) {
  const conditions = [];
  if (name) {
    conditions.push(eq(sql`lower(btrim(${categories.name}))`, name.trim().toLowerCase()));
  }
  if (slug) {
    conditions.push(eq(sql`lower(btrim(${categories.slug}))`, slug.trim().toLowerCase()));
  }
  if (conditions.length === 0) return null;

  const scopeOwner = shopId ? eq(categories.shopId, shopId) : eq(categories.scope, 'global');
  const baseConditions = [scopeOwner, or(...conditions)];
  if (excludeId) baseConditions.push(sql`${categories.id} <> ${excludeId}`);

  const rows = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(...baseConditions))
    .limit(1);
  return rows[0] ?? null;
}

export async function listCategories(
  db: DbExecutor,
  shopId: string,
  params: {
    q?: string;
    parentId?: string | null;
    scope?: 'all' | 'global' | 'shop';
    limit?: number;
    offset?: number;
  },
) {
  const { limit = 50, offset = 0, q, parentId, scope = 'all' } = params;
  const conditions = [scopedReadFilter(categories.shopId, categories.scope, shopId, scope)];

  if (q) {
    const search = or(
      ilike(categories.name, `%${q.trim()}%`),
      ilike(categories.slug, `%${q.trim()}%`),
    );
    if (search) conditions.push(search);
  }
  if (parentId !== undefined) {
    conditions.push(
      parentId === null ? sql`${categories.parentId} is null` : eq(categories.parentId, parentId),
    );
  }

  const filter = and(...conditions);

  const [items, totalResult] = await Promise.all([
    db.select().from(categories).where(filter).limit(limit).offset(offset).orderBy(categories.name),
    db.select({ count: count() }).from(categories).where(filter),
  ]);

  return { items, total: totalResult[0]?.count ?? 0 };
}

export async function assertNoCategoryCycle(
  db: DbExecutor,
  shopId: string,
  categoryId: string,
  newParentId: string,
): Promise<void> {
  if (newParentId === categoryId) {
    const error = new Error('Category cannot be its own parent') as Error & { code?: string };
    error.code = 'CYCLE_DETECTED';
    throw error;
  }

  await db.execute(
    sql`SELECT id FROM categories WHERE shop_id = ${shopId} AND id IN (${categoryId}, ${newParentId}) FOR UPDATE`,
  );

  const [parent] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.id, newParentId),
        scopedReadFilter(categories.shopId, categories.scope, shopId),
      ),
    )
    .limit(1);

  if (!parent) {
    const error = new Error('Parent category does not exist') as Error & { code?: string };
    error.code = 'PARENT_NOT_FOUND';
    throw error;
  }

  const cycleResult = await db.execute(sql`
    WITH RECURSIVE ancestors AS (
      SELECT id, parent_id FROM categories WHERE id = ${newParentId} AND (shop_id = ${shopId} OR scope = 'global')
      UNION ALL
      SELECT c.id, c.parent_id FROM categories c JOIN ancestors a ON c.id = a.parent_id WHERE (c.shop_id = ${shopId} OR c.scope = 'global')
    )
    SELECT id FROM ancestors WHERE id = ${categoryId} LIMIT 1
  `);

  if (cycleResult.length > 0) {
    const error = new Error('Circular category hierarchy detected') as Error & { code?: string };
    error.code = 'CYCLE_DETECTED';
    throw error;
  }
}

export async function updateCategory(
  db: DbExecutor,
  shopId: string,
  id: string,
  input: { name?: string; slug?: string; parentId?: string | null },
) {
  const [updated] = await db
    .update(categories)
    .set({
      ...(input.name ? { name: input.name.trim() } : {}),
      ...(input.slug ? { slug: input.slug.trim().toLowerCase() } : {}),
      ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(categories.id, id), eq(categories.shopId, shopId)))
    .returning();
  return updated ?? null;
}

export async function countSubcategories(db: DbExecutor, shopId: string, categoryId: string) {
  const [result] = await db
    .select({ count: count() })
    .from(categories)
    .where(and(eq(categories.parentId, categoryId), eq(categories.shopId, shopId)));
  return result?.count ?? 0;
}

export async function countCategoryProducts(db: DbExecutor, shopId: string, categoryId: string) {
  const [result] = await db
    .select({ count: count() })
    .from(productCategories)
    .innerJoin(categories, eq(productCategories.categoryId, categories.id))
    .where(and(eq(productCategories.categoryId, categoryId), eq(categories.shopId, shopId)));
  return result?.count ?? 0;
}

export async function deleteCategory(db: DbExecutor, shopId: string, id: string) {
  const deleted = await db
    .delete(categories)
    .where(and(eq(categories.id, id), eq(categories.shopId, shopId)))
    .returning({ id: categories.id });
  return deleted.length > 0;
}
