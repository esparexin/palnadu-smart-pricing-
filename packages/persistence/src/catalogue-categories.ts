import { and, asc, count, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { omitUndefined, type CategoryStatus } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import {
  assertSafeCategoryParent,
  inspectCategoryDependencies,
  resolveEffectiveEnabledCategoryIds,
} from './category-hierarchy.js';
import { scopedReadFilter } from './master-data.helpers.js';
import { categories } from './schema.js';

export interface CategoryMutationInput {
  name?: string;
  slug?: string;
  parentId?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  displayOrder?: number;
  status?: CategoryStatus;
}

export async function createCategory(
  db: DbExecutor,
  shopId: string | null,
  input: {
    name: string;
    slug: string;
    parentId?: string | null;
    description?: string | null;
    imageUrl?: string | null;
    displayOrder?: number;
    status?: CategoryStatus;
  },
) {
  if (input.parentId) {
    await assertSafeCategoryParent(db, shopId, null, input.parentId);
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
      description: input.description?.trim() || null,
      imageUrl: input.imageUrl?.trim() || null,
      displayOrder: input.displayOrder ?? 0,
      status: input.status ?? 'active',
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

export async function findGlobalCategoryById(db: DbExecutor, id: string) {
  const rows = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, id), eq(categories.scope, 'global')))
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
    status?: 'active' | 'archived' | 'all';
    enabledOnly?: boolean;
    limit?: number;
    offset?: number;
  },
) {
  const {
    limit = 50,
    offset = 0,
    q,
    parentId,
    scope = 'all',
    status = 'all',
    enabledOnly,
  } = params;
  const conditions = [scopedReadFilter(categories.shopId, categories.scope, shopId, scope)];

  if (status !== 'all') {
    conditions.push(eq(categories.status, status));
  }
  if (enabledOnly) {
    const enabledIds = await resolveEffectiveEnabledCategoryIds(db, shopId);
    if (enabledIds !== null) {
      if (enabledIds.length === 0) return { items: [], total: 0 };
      conditions.push(inArray(categories.id, enabledIds));
    }
  }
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
    db
      .select()
      .from(categories)
      .where(filter)
      .limit(limit)
      .offset(offset)
      .orderBy(asc(categories.displayOrder), asc(categories.name)),
    db.select({ count: count() }).from(categories).where(filter),
  ]);

  return { items, total: totalResult[0]?.count ?? 0 };
}

export async function assertNoCategoryCycle(
  db: DbExecutor,
  shopId: string | null,
  categoryId: string,
  newParentId: string,
): Promise<void> {
  return assertSafeCategoryParent(db, shopId, categoryId, newParentId);
}

export async function updateCategory(
  db: DbExecutor,
  shopId: string | null,
  id: string,
  input: CategoryMutationInput,
) {
  const patch = omitUndefined({
    name: input.name ? input.name.trim() : undefined,
    slug: input.slug ? input.slug.trim().toLowerCase() : undefined,
    parentId: input.parentId,
    description: input.description !== undefined ? input.description?.trim() || null : undefined,
    imageUrl: input.imageUrl !== undefined ? input.imageUrl?.trim() || null : undefined,
    displayOrder: input.displayOrder,
    status: input.status,
  });

  const ownership = shopId ? eq(categories.shopId, shopId) : eq(categories.scope, 'global');
  const [updated] = await db
    .update(categories)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(categories.id, id), ownership))
    .returning();
  return updated ?? null;
}

export async function countSubcategories(
  db: DbExecutor,
  shopId: string | null,
  categoryId: string,
) {
  return (await inspectCategoryDependencies(db, shopId, categoryId)).subcategories;
}

export async function countCategoryProducts(
  db: DbExecutor,
  shopId: string | null,
  categoryId: string,
) {
  return (await inspectCategoryDependencies(db, shopId, categoryId)).products;
}

export { inspectCategoryDependencies };

export async function deleteCategory(db: DbExecutor, shopId: string | null, id: string) {
  const ownership = shopId ? eq(categories.shopId, shopId) : eq(categories.scope, 'global');
  const deleted = await db
    .delete(categories)
    .where(and(eq(categories.id, id), ownership))
    .returning({ id: categories.id });
  return deleted.length > 0;
}
