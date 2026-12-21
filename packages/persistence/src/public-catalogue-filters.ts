import { and, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import { parseSpecFilters, type PublicFacetQuery } from '@palnadu/contracts';
import { buildDescendantCategoryFilterSql } from './category-hierarchy.js';
import { brands, categories, productCategories, products, productVariants } from './schema.js';

export interface PublicFilterOptions {
  includeSpecs?: boolean;
  enabledCategoryIds?: string[] | null;
}

function buildContainmentPayloads(specKey: string, val: string): SQL[] {
  const candidates: SQL[] = [
    sql`(${products.specifications} @> jsonb_build_object(${specKey}::text, to_jsonb(${val}::text)) OR ${products.specifications} @> jsonb_build_object(${specKey}::text, jsonb_build_array(${val}::text)))`,
  ];

  if (val === 'true' || val === 'false') {
    const boolVal = val === 'true';
    candidates.push(
      sql`${products.specifications} @> jsonb_build_object(${specKey}::text, to_jsonb(${boolVal}::boolean))`,
    );
  }

  if (/^-?\d+(?:\.\d+)?$/.test(val)) {
    const numVal = Number(val);
    if (Number.isFinite(numVal)) {
      candidates.push(
        sql`(${products.specifications} @> jsonb_build_object(${specKey}::text, to_jsonb(${numVal}::double precision)) OR ${products.specifications} @> jsonb_build_object(${specKey}::text, jsonb_build_array(to_jsonb(${numVal}::double precision))))`,
      );
    }
  }

  return candidates;
}

function buildVariantContainmentPayloads(specKey: string, val: string): SQL {
  const parts: SQL[] = [
    sql`pv.options @> jsonb_build_object(${specKey}::text, to_jsonb(${val}::text))`,
  ];
  if (/^-?\d+(?:\.\d+)?$/.test(val)) {
    const numVal = Number(val);
    if (Number.isFinite(numVal)) {
      parts.push(
        sql`pv.options @> jsonb_build_object(${specKey}::text, to_jsonb(${numVal}::double precision))`,
      );
    }
  }
  return or(...parts)!;
}

function parseNumericRangeToken(val: string): { min?: number; max?: number } | null {
  const match = /^range:(-?\d+(?:\.\d+)?)?:(-?\d+(?:\.\d+)?)?$/.exec(val);
  if (!match) return null;
  const min = match[1] !== undefined ? Number(match[1]) : undefined;
  const max = match[2] !== undefined ? Number(match[2]) : undefined;
  if (min === undefined && max === undefined) return null;
  if (
    (min !== undefined && !Number.isFinite(min)) ||
    (max !== undefined && !Number.isFinite(max))
  ) {
    return null;
  }
  return { min, max };
}

function buildNumericRangePredicate(specKey: string, min?: number, max?: number): SQL {
  const numericGuard = sql`((jsonb_typeof(${products.specifications} -> ${specKey}) = 'number') OR (jsonb_typeof(${products.specifications} -> ${specKey}) = 'string' AND (${products.specifications} ->> ${specKey}) ~ '^-?[0-9]+(\\.[0-9]+)?$'))`;
  const extracted = sql`(${products.specifications} ->> ${specKey})::double precision`;
  const bounds: SQL[] = [numericGuard];
  if (min !== undefined) bounds.push(sql`${extracted} >= ${min}`);
  if (max !== undefined) bounds.push(sql`${extracted} <= ${max}`);
  return and(...bounds)!;
}

export function buildSpecValueMatchCondition(
  shopId: string,
  specKey: string,
  values: string[],
): SQL {
  const valuePredicates: SQL[] = [];
  for (const val of values) {
    const range = parseNumericRangeToken(val);
    if (range) {
      valuePredicates.push(buildNumericRangePredicate(specKey, range.min, range.max));
      continue;
    }
    const productMatches = buildContainmentPayloads(specKey, val);
    const variantMatch = sql`EXISTS (SELECT 1 FROM ${productVariants} pv WHERE pv.product_id = ${products.id} AND pv.shop_id = ${shopId} AND (${buildVariantContainmentPayloads(specKey, val)}))`;
    valuePredicates.push(or(...productMatches, variantMatch)!);
  }
  return valuePredicates.length === 1 ? valuePredicates[0] : or(...valuePredicates)!;
}

export function buildEnabledCategoriesFilter(
  enabledCategoryIds: string[] | null | undefined,
): SQL | null {
  if (enabledCategoryIds === undefined || enabledCategoryIds === null) return null;
  if (enabledCategoryIds.length === 0) return sql`FALSE`;
  const idList = sql.join(
    enabledCategoryIds.map((id) => sql`${id}::uuid`),
    sql`, `,
  );
  return sql`EXISTS (
    SELECT 1 FROM ${productCategories} pc
    WHERE pc.product_id = ${products.id}
      AND pc.category_id IN (${idList})
  )`;
}

export function buildPublicCatalogueFilter(
  shopId: string,
  query: Partial<PublicFacetQuery>,
  options?: PublicFilterOptions,
): SQL {
  const { q, brandId, categoryId, brandSlug, categorySlug, specs } = query;
  const conditions: SQL[] = [eq(products.shopId, shopId), eq(products.status, 'published')];

  const enabledFilter = buildEnabledCategoriesFilter(options?.enabledCategoryIds);
  if (enabledFilter) conditions.push(enabledFilter);

  if (q) {
    const term = `%${q.trim()}%`;
    const searchFilter = or(
      ilike(products.name, term),
      ilike(products.slug, term),
      ilike(products.model, term),
      ilike(products.mpn, term),
      ilike(products.barcode, term),
      ilike(products.gtin, term),
      sql`EXISTS (SELECT 1 FROM ${productVariants} pv WHERE pv.product_id = ${products.id} AND pv.shop_id = ${shopId} AND (pv.sku ILIKE ${term} OR pv.model ILIKE ${term} OR pv.mpn ILIKE ${term} OR pv.barcode ILIKE ${term} OR pv.gtin ILIKE ${term}))`,
      sql`EXISTS (SELECT 1 FROM ${brands} b WHERE b.id = ${products.brandId} AND (b.shop_id = ${shopId} OR b.scope = 'global') AND (b.name ILIKE ${term} OR EXISTS (SELECT 1 FROM jsonb_array_elements_text(b.aliases) AS alias(val) WHERE alias.val ILIKE ${term})))`,
      sql`EXISTS (SELECT 1 FROM ${productCategories} pc INNER JOIN ${categories} c ON c.id = pc.category_id WHERE pc.product_id = ${products.id} AND c.status = 'active' AND (c.shop_id = ${shopId} OR c.scope = 'global') AND c.name ILIKE ${term})`,
    );
    if (searchFilter) conditions.push(searchFilter);
  }
  if (brandId) conditions.push(eq(products.brandId, brandId));
  if (brandSlug) {
    const normBrandSlug = brandSlug.trim().toLowerCase();
    conditions.push(
      sql`${products.brandId} IN (SELECT id FROM ${brands} WHERE (shop_id = ${shopId} OR scope = 'global') AND lower(btrim(slug)) = ${normBrandSlug})`,
    );
  }
  if (categoryId) {
    conditions.push(
      buildDescendantCategoryFilterSql(shopId, sql`${categories.id} = ${categoryId}`, products.id),
    );
  }
  if (categorySlug) {
    const normCatSlug = categorySlug.trim().toLowerCase();
    conditions.push(
      buildDescendantCategoryFilterSql(
        shopId,
        sql`lower(btrim(${categories.slug})) = ${normCatSlug}`,
        products.id,
      ),
    );
  }
  if (options?.includeSpecs !== false && specs) {
    const parsedSpecs = parseSpecFilters(specs);
    for (const [specKey, specValues] of Object.entries(parsedSpecs)) {
      if (specValues.length > 0) {
        conditions.push(buildSpecValueMatchCondition(shopId, specKey, specValues));
      }
    }
  }

  return and(...conditions) ?? eq(products.shopId, shopId);
}
