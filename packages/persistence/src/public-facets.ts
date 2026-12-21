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
import { buildPublicCatalogueFilter } from './public-catalogue-filters.js';
import { resolveFacetAttributeMeta, type FacetAttributeMeta } from './public-facet-meta.js';
import { products } from './schema.js';

function extractRawValues(raw: unknown): string[] {
  if (raw === undefined || raw === null) return [];
  if (Array.isArray(raw)) return raw.map((item) => String(item).trim()).filter(Boolean);
  if (typeof raw === 'boolean') return [raw ? 'true' : 'false'];
  const str = String(raw).trim();
  return str ? [str] : [];
}

function productMatchesSpecsExcept(
  specifications: Record<string, unknown>,
  activeSpecs: SpecFilterMap,
  skipKey?: string,
): boolean {
  for (const [k, allowed] of Object.entries(activeSpecs)) {
    if (k === skipKey || allowed.length === 0) continue;
    if (!extractRawValues(specifications[k]).some((v) => allowed.includes(v))) return false;
  }
  return true;
}

function collectCandidateSpecKeys(
  productRows: Array<{ specifications: Record<string, unknown> | null }>,
  activeSpecs: SpecFilterMap,
  scopedSlugs: Set<string> | null,
): Set<string> {
  const keys = new Set<string>(Object.keys(activeSpecs));
  for (const row of productRows) {
    const specs = row.specifications ?? {};
    for (const k of Object.keys(specs)) {
      if (scopedSlugs && !scopedSlugs.has(k) && !(k in activeSpecs)) continue;
      keys.add(k);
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
  productRows: Array<{ specifications: Record<string, unknown> | null }>,
  activeSpecs: SpecFilterMap,
  formatOpts: { unitSymbol?: string | null; optionLabels?: ReadonlyMap<string, string> },
): Map<string, { label: string; count: number }> {
  const counts = new Map<string, { label: string; count: number }>();
  for (const row of productRows) {
    const specs = row.specifications ?? {};
    if (!productMatchesSpecsExcept(specs, activeSpecs, key)) continue;
    for (const rawValue of new Set(extractRawValues(specs[key]))) {
      const label = formatSpecificationValue(key, rawValue, formatOpts);
      if (label) incrementCount(counts, rawValue, label);
    }
  }
  return counts;
}

function buildAttributeFacet(
  key: string,
  meta: FacetAttributeMeta | undefined,
  productRows: Array<{ specifications: Record<string, unknown> | null }>,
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
  const baseFilter = buildPublicCatalogueFilter(shopId, query, { includeSpecs: false });
  const [productRows, metaResult] = await Promise.all([
    db
      .select({ id: products.id, specifications: products.specifications })
      .from(products)
      .where(baseFilter)
      .orderBy(products.id),
    resolveFacetAttributeMeta(db, shopId, query),
  ]);

  if (productRows.length === 0) {
    return PublicCatalogueFacetsResponseSchema.parse({ attributes: [] });
  }

  const activeSpecs = parseSpecFilters(query.specs);
  const candidateKeys = collectCandidateSpecKeys(productRows, activeSpecs, metaResult.scopedSlugs);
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
