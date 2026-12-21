import { and, eq, inArray } from 'drizzle-orm';
import {
  formatSpecificationLabel,
  formatSpecificationValue,
  parseSpecFilters,
  PublicCatalogueFacetsResponseSchema,
  type PublicAttributeFacet,
  type PublicCatalogueFacetsResponse,
  type PublicFacetQuery,
  type SpecFilterMap,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { resolveEffectiveEnabledCategoryIds } from './category-hierarchy.js';
import { buildPublicCatalogueFilter } from './public-catalogue-filters.js';
import { resolveFacetAttributeMeta, type FacetAttributeMeta } from './public-facet-meta.js';
import { products, productVariants } from './schema.js';

interface FacetProductSpecRow {
  id: string;
  specifications: Record<string, unknown>;
  variantOptionsList: Array<Record<string, unknown>>;
}

function extractRawValues(raw: unknown): string[] {
  if (raw === undefined || raw === null) return [];
  if (Array.isArray(raw)) return raw.map((item) => String(item).trim()).filter(Boolean);
  if (typeof raw === 'boolean') return [raw ? 'true' : 'false'];
  const str = String(raw).trim();
  return str ? [str] : [];
}

function collectRowValuesForKey(row: FacetProductSpecRow, key: string): string[] {
  const vals = new Set<string>(extractRawValues(row.specifications[key]));
  for (const opts of row.variantOptionsList) {
    for (const v of extractRawValues(opts[key])) vals.add(v);
  }
  return [...vals];
}

function productMatchesSpecsExcept(
  row: FacetProductSpecRow,
  activeSpecs: SpecFilterMap,
  skipKey?: string,
): boolean {
  for (const [k, allowed] of Object.entries(activeSpecs)) {
    if (k === skipKey || allowed.length === 0) continue;
    if (!collectRowValuesForKey(row, k).some((v) => allowed.includes(v))) return false;
  }
  return true;
}

function collectCandidateSpecKeys(
  productRows: readonly FacetProductSpecRow[],
  activeSpecs: SpecFilterMap,
  scopedSlugs: Set<string> | null,
  metaBySlug: ReadonlyMap<string, FacetAttributeMeta>,
): Set<string> {
  const keys = new Set<string>(Object.keys(activeSpecs));
  const addKey = (k: string) => {
    if (scopedSlugs && !scopedSlugs.has(k) && !(k in activeSpecs)) return;
    if (metaBySlug.get(k)?.isFilterable === false && !(k in activeSpecs)) return;
    keys.add(k);
  };
  for (const row of productRows) {
    for (const k of Object.keys(row.specifications)) addKey(k);
    for (const opts of row.variantOptionsList) {
      for (const k of Object.keys(opts)) addKey(k);
    }
  }
  return keys;
}

function incrementCount(
  counts: Map<string, { label: string; count: number }>,
  rawValue: string,
  label: string,
) {
  const existing = counts.get(rawValue);
  if (existing) existing.count += 1;
  else counts.set(rawValue, { label, count: 1 });
}

function includeMissingActiveValues(
  counts: Map<string, { label: string; count: number }>,
  key: string,
  activeForKey: string[],
  formatOpts: { unitSymbol?: string | null; optionLabels?: ReadonlyMap<string, string> },
) {
  for (const activeVal of activeForKey) {
    if (counts.has(activeVal)) continue;
    const label = formatSpecificationValue(key, activeVal, formatOpts);
    if (label) counts.set(activeVal, { label, count: 0 });
  }
}

function tallySpecValues(
  key: string,
  productRows: readonly FacetProductSpecRow[],
  activeSpecs: SpecFilterMap,
  formatOpts: { unitSymbol?: string | null; optionLabels?: ReadonlyMap<string, string> },
): Map<string, { label: string; count: number }> {
  const counts = new Map<string, { label: string; count: number }>();
  for (const row of productRows) {
    if (!productMatchesSpecsExcept(row, activeSpecs, key)) continue;
    for (const rawValue of collectRowValuesForKey(row, key)) {
      const label = formatSpecificationValue(key, rawValue, formatOpts);
      if (label) incrementCount(counts, rawValue, label);
    }
  }
  return counts;
}

function buildAttributeFacet(
  key: string,
  meta: FacetAttributeMeta | undefined,
  productRows: readonly FacetProductSpecRow[],
  activeSpecs: SpecFilterMap,
): PublicAttributeFacet | null {
  const formatOpts = { unitSymbol: meta?.unitSymbol, optionLabels: meta?.optionLabels };
  const counts = tallySpecValues(key, productRows, activeSpecs, formatOpts);
  const activeForKey = activeSpecs[key] ?? [];
  includeMissingActiveValues(counts, key, activeForKey, formatOpts);

  if (counts.size < 2 && activeForKey.length === 0) return null;

  const values = [...counts.entries()]
    .map(([value, entry]) => ({ value, label: entry.label, count: entry.count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return {
    slug: key,
    name: meta?.name ?? formatSpecificationLabel(key),
    valueType: meta?.valueType ?? 'text',
    unitSymbol: meta?.unitSymbol ?? null,
    sortOrder: meta?.sortOrder ?? 999,
    values,
  };
}

export async function listPublicCatalogueFacets(
  db: DbExecutor,
  shopId: string,
  query: Partial<PublicFacetQuery>,
): Promise<PublicCatalogueFacetsResponse> {
  const enabledCategoryIds = await resolveEffectiveEnabledCategoryIds(db, shopId);
  const baseFilter = buildPublicCatalogueFilter(shopId, query, {
    includeSpecs: false,
    enabledCategoryIds,
  });
  const [rawProducts, metaResult] = await Promise.all([
    db
      .select({ id: products.id, specifications: products.specifications })
      .from(products)
      .where(baseFilter)
      .orderBy(products.id),
    resolveFacetAttributeMeta(db, shopId, query),
  ]);

  if (rawProducts.length === 0) {
    return PublicCatalogueFacetsResponseSchema.parse({ attributes: [] });
  }

  const productIds = rawProducts.map((p) => p.id);
  const variantRows = await db
    .select({ productId: productVariants.productId, options: productVariants.options })
    .from(productVariants)
    .where(and(inArray(productVariants.productId, productIds), eq(productVariants.shopId, shopId)));

  const variantsByProduct = new Map<string, Array<Record<string, unknown>>>();
  for (const v of variantRows) {
    const list = variantsByProduct.get(v.productId) ?? [];
    list.push(v.options ?? {});
    variantsByProduct.set(v.productId, list);
  }

  const productRows: FacetProductSpecRow[] = rawProducts.map((p) => ({
    id: p.id,
    specifications: p.specifications ?? {},
    variantOptionsList: variantsByProduct.get(p.id) ?? [],
  }));

  const activeSpecs = parseSpecFilters(query.specs);
  const candidateKeys = collectCandidateSpecKeys(
    productRows,
    activeSpecs,
    metaResult.scopedSlugs,
    metaResult.metaBySlug,
  );
  const attributes: PublicAttributeFacet[] = [];

  for (const key of candidateKeys) {
    const facet = buildAttributeFacet(
      key,
      metaResult.metaBySlug.get(key),
      productRows,
      activeSpecs,
    );
    if (facet) attributes.push(facet);
  }

  attributes.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  return PublicCatalogueFacetsResponseSchema.parse({ attributes });
}
