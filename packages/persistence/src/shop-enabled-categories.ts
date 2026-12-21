import { and, asc, eq } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { findActiveVisibleCategoriesByIds } from './category-hierarchy.js';
import { persistenceError, scopedReadFilter } from './master-data.helpers.js';
import { categories, shopEnabledCategories, shops } from './schema.js';

/** Lists the enabled categories/domains configured for a shop without mutating global categories. */
export async function listShopEnabledCategories(db: DbExecutor, shopId: string) {
  const [shopRow, rows] = await Promise.all([
    db
      .select({ categoriesConfigured: shops.categoriesConfigured })
      .from(shops)
      .where(eq(shops.id, shopId))
      .limit(1),
    db
      .select({ category: categories })
      .from(shopEnabledCategories)
      .innerJoin(categories, eq(shopEnabledCategories.categoryId, categories.id))
      .where(
        and(
          eq(shopEnabledCategories.shopId, shopId),
          eq(categories.status, 'active'),
          scopedReadFilter(categories.shopId, categories.scope, shopId),
        ),
      )
      .orderBy(asc(categories.displayOrder), asc(categories.name)),
  ]);

  const items = rows.map((r) => r.category);
  return {
    isConfigured: Boolean(shopRow[0]?.categoriesConfigured),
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
    const allowed = await findActiveVisibleCategoriesByIds(db, shopId, uniqueIds);
    if (allowed.length !== uniqueIds.length) {
      throw persistenceError(
        'CATEGORY_NOT_FOUND',
        'One or more enabled categories do not exist or are archived in active shop scope',
      );
    }
  }

  await db
    .update(shops)
    .set({ categoriesConfigured: true, updatedAt: new Date() })
    .where(eq(shops.id, shopId));
  await db.delete(shopEnabledCategories).where(eq(shopEnabledCategories.shopId, shopId));
  if (uniqueIds.length > 0) {
    await db
      .insert(shopEnabledCategories)
      .values(uniqueIds.map((categoryId) => ({ shopId, categoryId })));
  }

  return listShopEnabledCategories(db, shopId);
}
