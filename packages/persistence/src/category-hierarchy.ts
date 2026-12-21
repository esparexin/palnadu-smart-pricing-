import { and, count, eq, inArray, sql, type SQL } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { persistenceError, scopedReadFilter } from './master-data.helpers.js';
import {
  categories,
  categoryAttributes,
  categoryTemplateAssignments,
  masterModels,
  productCategories,
  shopEnabledCategories,
  shops,
} from './schema.js';

export interface CategoryDependencies {
  subcategories: number;
  products: number;
  templateAssignments: number;
  categoryAttributes: number;
  masterModels: number;
  shopEnablements: number;
}

/** Checks whether a shop has explicitly configured its enabled categories and returns allowed IDs if so. */
export async function resolveEffectiveEnabledCategoryIds(
  db: DbExecutor,
  shopId: string,
): Promise<string[] | null> {
  const [shopRow] = await db
    .select({ categoriesConfigured: shops.categoriesConfigured })
    .from(shops)
    .where(eq(shops.id, shopId))
    .limit(1);

  if (!shopRow?.categoriesConfigured) return null;

  const rows = await db.execute<{ id: string }>(sql`
    WITH RECURSIVE enabled_tree AS (
      SELECT c.id, c.parent_id
      FROM ${categories} c
      INNER JOIN ${shopEnabledCategories} sec ON sec.category_id = c.id
      WHERE sec.shop_id = ${shopId}
        AND c.status = 'active'
        AND (c.shop_id = ${shopId} OR c.scope = 'global')
      UNION
      SELECT child.id, child.parent_id
      FROM ${categories} child
      INNER JOIN enabled_tree et ON child.parent_id = et.id
      WHERE child.status = 'active'
        AND (child.shop_id = ${shopId} OR child.scope = 'global')
    )
    SELECT id FROM enabled_tree
  `);

  return rows.map((r) => r.id);
}

/** Builds a recursive descendant-category product filter across arbitrary active hierarchy depth. */
export function buildDescendantCategoryFilterSql(
  shopId: string,
  anchorCondition: SQL,
  productIdCol: unknown,
): SQL {
  return sql`${productIdCol} IN (
    WITH RECURSIVE target_categories AS (
      SELECT id
      FROM ${categories}
      WHERE ${anchorCondition}
        AND ${categories.status} = 'active'
        AND (${categories.shopId} = ${shopId} OR ${categories.scope} = 'global')
      UNION
      SELECT child.id
      FROM ${categories} child
      INNER JOIN target_categories tc ON child.parent_id = tc.id
      WHERE child.status = 'active'
        AND (child.shop_id = ${shopId} OR child.scope = 'global')
    )
    SELECT pc.product_id
    FROM ${productCategories} pc
    WHERE pc.category_id IN (SELECT id FROM target_categories)
  )`;
}

/** Validates parent ownership and rejects self-parenting or cycles across shop/global trees. */
export async function assertSafeCategoryParent(
  db: DbExecutor,
  ownerShopId: string | null,
  categoryId: string | null,
  newParentId: string,
): Promise<void> {
  if (categoryId && newParentId === categoryId) {
    throw persistenceError('CYCLE_DETECTED', 'Category cannot be its own parent');
  }

  if (categoryId) {
    const lockScope = ownerShopId
      ? sql`(shop_id = ${ownerShopId} OR scope = 'global')`
      : sql`scope = 'global'`;
    await db.execute(
      sql`SELECT id FROM ${categories} WHERE ${lockScope} AND id IN (${categoryId}, ${newParentId}) FOR UPDATE`,
    );
  }

  const parentFilter = ownerShopId
    ? and(
        eq(categories.id, newParentId),
        scopedReadFilter(categories.shopId, categories.scope, ownerShopId),
      )
    : and(eq(categories.id, newParentId), eq(categories.scope, 'global'));

  const [parent] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(parentFilter)
    .limit(1);
  if (!parent) {
    throw persistenceError(
      'PARENT_NOT_FOUND',
      ownerShopId
        ? 'Parent category does not exist in active shop scope'
        : 'Global category parent must be an existing global category',
    );
  }

  if (!categoryId) return;

  const ancestorScope = ownerShopId
    ? sql`(c.shop_id = ${ownerShopId} OR c.scope = 'global')`
    : sql`c.scope = 'global'`;

  const cycleResult = await db.execute(sql`
    WITH RECURSIVE ancestors AS (
      SELECT id, parent_id
      FROM ${categories} c
      WHERE c.id = ${newParentId} AND ${ancestorScope}
      UNION ALL
      SELECT c.id, c.parent_id
      FROM ${categories} c
      INNER JOIN ancestors a ON c.id = a.parent_id
      WHERE ${ancestorScope}
    )
    SELECT id FROM ancestors WHERE id = ${categoryId} LIMIT 1
  `);

  if (cycleResult.length > 0) {
    throw persistenceError('CYCLE_DETECTED', 'Circular category hierarchy detected');
  }
}

/** Counts all dependencies for a category across applicable shop or global scope. */
export async function inspectCategoryDependencies(
  db: DbExecutor,
  ownerShopId: string | null,
  categoryId: string,
): Promise<CategoryDependencies> {
  const childWhere = ownerShopId
    ? and(eq(categories.parentId, categoryId), eq(categories.shopId, ownerShopId))
    : eq(categories.parentId, categoryId);

  const [subRow, prodRow, tplRow, attrRow, modelRow, enabledRow] = await Promise.all([
    db.select({ count: count() }).from(categories).where(childWhere),
    db
      .select({ count: count() })
      .from(productCategories)
      .where(eq(productCategories.categoryId, categoryId)),
    db
      .select({ count: count() })
      .from(categoryTemplateAssignments)
      .where(eq(categoryTemplateAssignments.categoryId, categoryId)),
    db
      .select({ count: count() })
      .from(categoryAttributes)
      .where(eq(categoryAttributes.categoryId, categoryId)),
    db.select({ count: count() }).from(masterModels).where(eq(masterModels.categoryId, categoryId)),
    db
      .select({ count: count() })
      .from(shopEnabledCategories)
      .where(eq(shopEnabledCategories.categoryId, categoryId)),
  ]);

  return {
    subcategories: subRow[0]?.count ?? 0,
    products: prodRow[0]?.count ?? 0,
    templateAssignments: tplRow[0]?.count ?? 0,
    categoryAttributes: attrRow[0]?.count ?? 0,
    masterModels: modelRow[0]?.count ?? 0,
    shopEnablements: enabledRow[0]?.count ?? 0,
  };
}

/** Returns IDs of all active categories in a shop's directly enabled list (without descendants). */
export async function listDirectlyEnabledCategoryIds(
  db: DbExecutor,
  shopId: string,
): Promise<string[]> {
  const rows = await db
    .select({ categoryId: shopEnabledCategories.categoryId })
    .from(shopEnabledCategories)
    .where(eq(shopEnabledCategories.shopId, shopId));
  return rows.map((r) => r.categoryId);
}

/** Validates that every candidate category ID is visible and active in the given shop. */
export async function findActiveVisibleCategoriesByIds(
  db: DbExecutor,
  shopId: string,
  ids: readonly string[],
) {
  if (ids.length === 0) return [];
  return db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        inArray(categories.id, [...ids]),
        eq(categories.status, 'active'),
        scopedReadFilter(categories.shopId, categories.scope, shopId),
      ),
    );
}
