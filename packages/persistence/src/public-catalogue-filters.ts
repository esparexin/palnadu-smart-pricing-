import { and, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { parseSpecFilters, type PublicFacetQuery } from '@palnadu/contracts';
import { brands, categories, productCategories, products, productVariants } from './schema.js';

export function buildDescendantCategoryFilter(shopId: string, anchorCondition: SQL): SQL {
  return sql`${products.id} IN (WITH RECURSIVE target_categories AS (SELECT id FROM ${categories} WHERE ${anchorCondition} AND (${categories.shopId} = ${shopId} OR ${categories.scope} = 'global') UNION SELECT child.id FROM ${categories} child INNER JOIN target_categories tc ON child.parent_id = tc.id WHERE (child.shop_id = ${shopId} OR child.scope = 'global')) SELECT pc.product_id FROM ${productCategories} pc WHERE pc.category_id IN (SELECT id FROM target_categories))`;
}

export function buildSpecValueMatchCondition(specKey: string, values: string[]): SQL {
  const literals = sql.join(
    values.map((v) => sql`${v}`),
    sql`, `,
  );
  return sql`(jsonb_exists(${products.specifications}, ${specKey}) AND ((jsonb_typeof(${products.specifications} -> ${specKey}) = 'array' AND EXISTS (SELECT 1 FROM jsonb_array_elements_text(${products.specifications} -> ${specKey}) AS elem(val) WHERE elem.val IN (${literals}))) OR (jsonb_typeof(${products.specifications} -> ${specKey}) <> 'array' AND (${products.specifications} ->> ${specKey}) IN (${literals}))))`;
}

export function buildPublicCatalogueFilter(
  shopId: string,
  query: Partial<PublicFacetQuery>,
  options?: { includeSpecs?: boolean },
): SQL {
  const { q, brandId, categoryId, brandSlug, categorySlug, specs } = query;
  const conditions: SQL[] = [eq(products.shopId, shopId), eq(products.status, 'published')];

  if (q) {
    const term = `%${q.trim()}%`;
    const searchFilter = or(
      ilike(products.name, term),
      ilike(products.slug, term),
      ilike(products.model, term),
      sql`EXISTS (SELECT 1 FROM ${productVariants} pv WHERE pv.product_id = ${products.id} AND pv.shop_id = ${shopId} AND (pv.sku ILIKE ${term} OR pv.model ILIKE ${term}))`,
      sql`EXISTS (SELECT 1 FROM ${brands} b WHERE b.id = ${products.brandId} AND (b.shop_id = ${shopId} OR b.scope = 'global') AND b.name ILIKE ${term})`,
      sql`EXISTS (SELECT 1 FROM ${productCategories} pc INNER JOIN ${categories} c ON c.id = pc.category_id WHERE pc.product_id = ${products.id} AND (c.shop_id = ${shopId} OR c.scope = 'global') AND c.name ILIKE ${term})`,
    );
    if (searchFilter) conditions.push(searchFilter);
  }
  if (brandId) conditions.push(eq(products.brandId, brandId));
  if (brandSlug) {
    const normBrandSlug = brandSlug.trim().toLowerCase();
    conditions.push(
      sql`${products.brandId} IN (SELECT id FROM brands WHERE (shop_id = ${shopId} OR scope = 'global') AND lower(btrim(slug)) = ${normBrandSlug})`,
    );
  }
  if (categoryId) {
    conditions.push(buildDescendantCategoryFilter(shopId, sql`${categories.id} = ${categoryId}`));
  }
  if (categorySlug) {
    const normCatSlug = categorySlug.trim().toLowerCase();
    conditions.push(
      buildDescendantCategoryFilter(shopId, sql`lower(btrim(${categories.slug})) = ${normCatSlug}`),
    );
  }
  if (options?.includeSpecs !== false && specs) {
    const parsedSpecs = parseSpecFilters(specs);
    for (const [specKey, specValues] of Object.entries(parsedSpecs)) {
      if (specValues.length > 0) {
        conditions.push(buildSpecValueMatchCondition(specKey, specValues));
      }
    }
  }

  return and(...conditions) ?? eq(products.shopId, shopId);
}
