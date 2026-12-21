import { and, asc, eq, inArray } from 'drizzle-orm';
import {
  collectCategoryBranchIds,
  type MasterAttributeOption,
  type PublicFacetQuery,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { scopedReadFilter } from './master-data.helpers.js';
import {
  categories,
  categoryAttributes,
  categoryTemplateAssignments,
  masterAttributes,
  masterUnits,
  productFormTemplateFields,
  productFormTemplates,
} from './schema.js';

export interface FacetAttributeMeta {
  slug: string;
  name: string;
  valueType: string;
  unitSymbol: string | null;
  optionLabels: Map<string, string>;
  sortOrder: number;
  isFilterable: boolean;
}

function collectSelectedBranchAndDescendants(
  targetCatIds: readonly string[],
  allCats: Array<{ id: string; parentId: string | null }>,
): Set<string> {
  const result = new Set<string>(collectCategoryBranchIds(targetCatIds, allCats));
  const queue = [...targetCatIds];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const c of allCats) {
      if (c.parentId === current && !result.has(c.id)) {
        result.add(c.id);
        queue.push(c.id);
      }
    }
  }
  return result;
}

function upsertAttributeMeta(
  target: Map<string, FacetAttributeMeta>,
  slug: string,
  meta: Omit<FacetAttributeMeta, 'slug' | 'optionLabels'> & {
    options?: MasterAttributeOption[] | null;
  },
): void {
  const existing = target.get(slug);
  const optionLabels = new Map(existing?.optionLabels ?? []);
  for (const opt of meta.options ?? []) optionLabels.set(opt.value, opt.label);
  target.set(slug, {
    slug,
    name: existing?.name || meta.name,
    valueType: meta.valueType || existing?.valueType || 'text',
    unitSymbol: meta.unitSymbol ?? existing?.unitSymbol ?? null,
    optionLabels,
    sortOrder: existing ? Math.min(existing.sortOrder, meta.sortOrder) : meta.sortOrder,
    isFilterable: meta.isFilterable,
  });
}

function seedBaseAttributeMeta(
  attrRows: Array<typeof masterAttributes.$inferSelect>,
  unitMap: ReadonlyMap<string, string>,
) {
  const attrById = new Map(attrRows.map((a) => [a.id, a]));
  const metaBySlug = new Map<string, FacetAttributeMeta>();
  for (const a of attrRows) {
    upsertAttributeMeta(metaBySlug, a.slug, {
      name: a.name,
      valueType: a.valueType,
      unitSymbol: a.unitId ? (unitMap.get(a.unitId) ?? null) : null,
      options: a.options,
      sortOrder: 500,
      isFilterable: a.isFilterable,
    });
  }
  return { attrById, metaBySlug };
}

function collectMatchedCategoryIds(
  catRows: Array<{ id: string; slug: string }>,
  query: Partial<PublicFacetQuery>,
): string[] {
  const normSlug = query.categorySlug?.trim().toLowerCase();
  return catRows
    .filter(
      (c) =>
        (query.categoryId && c.id === query.categoryId) ||
        (normSlug && c.slug.toLowerCase() === normSlug),
    )
    .map((c) => c.id);
}

function applyFieldAndDirectMeta(params: {
  tplFields: Array<{
    attributeId: string;
    sortOrder: number;
    labelOverride: string | null;
    unitIdOverride: string | null;
    optionsOverride: MasterAttributeOption[] | null;
    isActive: boolean;
  }>;
  directAttrs: Array<{ attributeId: string; sortOrder: number }>;
  attrById: ReadonlyMap<string, typeof masterAttributes.$inferSelect>;
  unitMap: ReadonlyMap<string, string>;
  metaBySlug: Map<string, FacetAttributeMeta>;
}): Set<string> | null {
  const scopedSlugs = new Set<string>();
  for (const field of params.tplFields) {
    const attr = field.isActive ? params.attrById.get(field.attributeId) : undefined;
    if (!attr) continue;
    scopedSlugs.add(attr.slug);
    const unitId = field.unitIdOverride ?? attr.unitId;
    upsertAttributeMeta(params.metaBySlug, attr.slug, {
      name: field.labelOverride || attr.name,
      valueType: attr.valueType,
      unitSymbol: unitId ? (params.unitMap.get(unitId) ?? null) : null,
      options: field.optionsOverride ?? attr.options,
      sortOrder: field.sortOrder,
      isFilterable: attr.isFilterable,
    });
  }
  for (const ca of params.directAttrs) {
    const attr = params.attrById.get(ca.attributeId);
    if (!attr) continue;
    scopedSlugs.add(attr.slug);
    upsertAttributeMeta(params.metaBySlug, attr.slug, {
      name: attr.name,
      valueType: attr.valueType,
      unitSymbol: attr.unitId ? (params.unitMap.get(attr.unitId) ?? null) : null,
      options: attr.options,
      sortOrder: ca.sortOrder,
      isFilterable: attr.isFilterable,
    });
  }
  return scopedSlugs.size > 0 ? scopedSlugs : null;
}

/** Resolves master attribute metadata, units, options, and category applicability for facets. */
export async function resolveFacetAttributeMeta(
  db: DbExecutor,
  shopId: string,
  query: Partial<PublicFacetQuery>,
): Promise<{ scopedSlugs: Set<string> | null; metaBySlug: Map<string, FacetAttributeMeta> }> {
  const [catRows, unitRows, attrRows] = await Promise.all([
    db
      .select({ id: categories.id, slug: categories.slug, parentId: categories.parentId })
      .from(categories)
      .where(scopedReadFilter(categories.shopId, categories.scope, shopId))
      .orderBy(asc(categories.name)),
    db
      .select({ id: masterUnits.id, symbol: masterUnits.symbol })
      .from(masterUnits)
      .where(scopedReadFilter(masterUnits.shopId, masterUnits.scope, shopId))
      .orderBy(asc(masterUnits.name)),
    db
      .select()
      .from(masterAttributes)
      .where(scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId))
      .orderBy(asc(masterAttributes.name)),
  ]);

  const unitMap = new Map(unitRows.map((u) => [u.id, u.symbol]));
  const { attrById, metaBySlug } = seedBaseAttributeMeta(attrRows, unitMap);
  const matchedCatIds = collectMatchedCategoryIds(catRows, query);
  if (matchedCatIds.length === 0) return { scopedSlugs: null, metaBySlug };

  const relevantCatIds = [...collectSelectedBranchAndDescendants(matchedCatIds, catRows)];
  const [assignments, directAttrs] = await Promise.all([
    db
      .select()
      .from(categoryTemplateAssignments)
      .where(
        and(
          inArray(categoryTemplateAssignments.categoryId, relevantCatIds),
          scopedReadFilter(
            categoryTemplateAssignments.shopId,
            categoryTemplateAssignments.scope,
            shopId,
          ),
        ),
      )
      .orderBy(asc(categoryTemplateAssignments.createdAt)),
    db
      .select()
      .from(categoryAttributes)
      .where(inArray(categoryAttributes.categoryId, relevantCatIds))
      .orderBy(asc(categoryAttributes.sortOrder)),
  ]);

  const tplIds = [...new Set(assignments.map((a) => a.templateId))];
  const tplFields =
    tplIds.length > 0
      ? await db
          .select({
            attributeId: productFormTemplateFields.attributeId,
            sortOrder: productFormTemplateFields.sortOrder,
            labelOverride: productFormTemplateFields.labelOverride,
            unitIdOverride: productFormTemplateFields.unitIdOverride,
            optionsOverride: productFormTemplateFields.optionsOverride,
            isActive: productFormTemplates.isActive,
          })
          .from(productFormTemplateFields)
          .innerJoin(
            productFormTemplates,
            eq(productFormTemplateFields.templateId, productFormTemplates.id),
          )
          .where(inArray(productFormTemplateFields.templateId, tplIds))
          .orderBy(asc(productFormTemplateFields.sortOrder))
      : [];

  return {
    scopedSlugs: applyFieldAndDirectMeta({ tplFields, directAttrs, attrById, unitMap, metaBySlug }),
    metaBySlug,
  };
}
