import { and, asc, eq, inArray } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { persistenceError, scopedReadFilter } from './master-data.helpers.js';
import { categories, shopEnabledCategories } from './schema.js';

/** Lists the enabled categories/domains configured for a shop without mutating global categories. */
export async function listShopEnabledCategories(db: DbExecutor, shopId: string) {
  const rows = await db
    .select({ category: categories })
    .from(shopEnabledCategories)
    .innerJoin(categories, eq(shopEnabledCategories.categoryId, categories.id))
    .where(
      and(
        eq(shopEnabledCategories.shopId, shopId),
        scopedReadFilter(categories.shopId, categories.scope, shopId),
      ),
    )
    .orderBy(asc(categories.name));

  const items = rows.map((r) => r.category);
  return {
    categoryIds: items.map((c) => c.id),
    categories: items,
  };
}

/** Replaces the enabled categories for a shop inside a transaction after verifying category visibility. */
export async function replaceShopEnabledCategories(
  db: DbExecutor,
  shopId: string,
  categoryIds: readonly string[],
) {
  const uniqueIds = Array.from(new Set(categoryIds));
  if (uniqueIds.length > 0) {
    const allowed = await db
      .select({ id: categories.id })
      .from(categories)
      .where(
        and(
          inArray(categories.id, uniqueIds),
          scopedReadFilter(categories.shopId, categories.scope, shopId),
        ),
      );
    if (allowed.length !== uniqueIds.length) {
      throw persistenceError(
        'CATEGORY_NOT_FOUND',
        'One or more enabled categories do not exist in active shop scope',
      );
    }
  }

  await db.delete(shopEnabledCategories).where(eq(shopEnabledCategories.shopId, shopId));
  if (uniqueIds.length > 0) {
    await db
      .insert(shopEnabledCategories)
      .values(uniqueIds.map((categoryId) => ({ shopId, categoryId })));
  }

  return listShopEnabledCategories(db, shopId);
}
