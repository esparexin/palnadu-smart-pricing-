import { and, asc, eq, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { resolveEffectiveEnabledCategoryIds } from './category-hierarchy.js';
import { buildEnabledCategoriesFilter } from './public-catalogue-filters.js';
import { brands, categories, productCategories, products } from './schema.js';

export async function listPublicCategories(
  db: DbExecutor,
  shopId: string,
  params?: { q?: string },
): Promise<Array<typeof categories.$inferSelect>> {
  const enabledCategoryIds = await resolveEffectiveEnabledCategoryIds(db, shopId);
  if (enabledCategoryIds !== null && enabledCategoryIds.length === 0) {
    return [];
  }

  const enabledList =
    enabledCategoryIds !== null
      ? sql.join(
          enabledCategoryIds.map((id) => sql`${id}::uuid`),
          sql`, `,
        )
      : null;

  const enabledIdFilter = enabledList ? sql`AND c.id IN (${enabledList})` : sql``;
  const descendantEnabledFilter = enabledList ? sql`AND pc.category_id IN (${enabledList})` : sql``;

  const conditions: SQL[] = [
    eq(categories.status, 'active'),
    sql`(${categories.shopId} = ${shopId} OR ${categories.scope} = 'global')`,
    ...(enabledCategoryIds !== null ? [inArray(categories.id, enabledCategoryIds)] : []),
    sql`EXISTS (
      WITH RECURSIVE branch AS (
        SELECT c.id FROM ${categories} c
        WHERE c.id = ${categories.id}
          AND c.status = 'active'
          AND (c.shop_id = ${shopId} OR c.scope = 'global')
          ${enabledIdFilter}
        UNION
        SELECT child.id FROM ${categories} child
        INNER JOIN branch b ON child.parent_id = b.id
        WHERE child.status = 'active'
          AND (child.shop_id = ${shopId} OR child.scope = 'global')
      )
      SELECT 1 FROM ${productCategories} pc
      INNER JOIN ${products} p ON pc.product_id = p.id
      WHERE pc.category_id IN (SELECT id FROM branch)
        ${descendantEnabledFilter}
        AND p.shop_id = ${shopId}
        AND p.status = 'published'
    )`,
  ];

  if (params?.q) {
    const term = `%${params.q.trim()}%`;
    conditions.push(or(ilike(categories.name, term), ilike(categories.slug, term))!);
  }
  return db
    .select()
    .from(categories)
    .where(and(...conditions))
    .orderBy(asc(categories.displayOrder), asc(categories.name));
}

export async function listPublicBrands(
  db: DbExecutor,
  shopId: string,
  params?: { q?: string },
): Promise<Array<typeof brands.$inferSelect>> {
  const enabledCategoryIds = await resolveEffectiveEnabledCategoryIds(db, shopId);
  if (enabledCategoryIds !== null && enabledCategoryIds.length === 0) {
    return [];
  }

  const enabledClause = buildEnabledCategoriesFilter(enabledCategoryIds);
  const conditions: SQL[] = [
    sql`(${brands.shopId} = ${shopId} OR ${brands.scope} = 'global')`,
    sql`EXISTS (
      SELECT 1 FROM ${products}
      WHERE ${products.brandId} = ${brands.id}
      AND ${products.shopId} = ${shopId}
      AND ${products.status} = 'published'
      ${enabledClause ? sql`AND ${enabledClause}` : sql``}
    )`,
  ];
  if (params?.q) {
    const term = `%${params.q.trim()}%`;
    conditions.push(or(ilike(brands.name, term), ilike(brands.slug, term))!);
  }
  return db
    .select()
    .from(brands)
    .where(and(...conditions))
    .orderBy(asc(brands.name));
}
