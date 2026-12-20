import type { CategoryResponse } from './catalogue.js';
import { getCategoryAncestorChain } from './form-template-resolution.js';
import {
  QUICK_PRODUCT_PRESETS,
  type ProductGroupId,
  type QuickProductPreset,
} from './quick-product-presets.js';

export interface MatchedQuickPreset {
  preset: QuickProductPreset;
  categoryId: string;
}

/** Finds the first matching category ID for a quick product preset using ordered slug fallbacks. */
export function findQuickPresetCategoryId(
  preset: QuickProductPreset,
  categories: readonly Pick<CategoryResponse, 'id' | 'slug'>[],
): string | null {
  for (const slug of preset.categorySlugs) {
    const match = categories.find((c) => c.slug === slug);
    if (match) return match.id;
  }
  return null;
}

/** Resolves all quick product presets that map to an available category. */
export function resolveMatchedQuickPresets(
  categories: readonly Pick<CategoryResponse, 'id' | 'slug'>[],
): MatchedQuickPreset[] {
  return QUICK_PRODUCT_PRESETS.map((preset) => ({
    preset,
    categoryId: findQuickPresetCategoryId(preset, categories),
  })).filter((entry): entry is MatchedQuickPreset => entry.categoryId !== null);
}

/** Checks whether a preset's target category and spec defaults match the current form state. */
export function isQuickPresetActive(
  preset: QuickProductPreset,
  categoryId: string,
  selectedCategoryIds: readonly string[],
  specifications: Record<string, unknown>,
): boolean {
  if (!selectedCategoryIds.includes(categoryId)) return false;
  return Object.entries(preset.specDefaults).every(([k, v]) => {
    const cur = specifications[k];
    return Array.isArray(v) ? Array.isArray(cur) && v.every((x) => cur.includes(x)) : cur === v;
  });
}

/** Infers the active product group from selected categories and current specification values. */
export function inferProductGroupFromSelection(
  entries: readonly MatchedQuickPreset[],
  selectedCategoryIds: readonly string[],
  categories: readonly Pick<CategoryResponse, 'id' | 'parentId'>[],
  specifications: Record<string, unknown>,
): ProductGroupId | null {
  if (selectedCategoryIds.length === 0) return null;
  const exactSpecMatch = entries.find((e) =>
    isQuickPresetActive(e.preset, e.categoryId, selectedCategoryIds, specifications),
  );
  if (exactSpecMatch) return exactSpecMatch.preset.group;
  const branchIds = new Set(
    selectedCategoryIds.flatMap((id) => getCategoryAncestorChain(id, categories).map((c) => c.id)),
  );
  const direct = entries.find(
    (e) => selectedCategoryIds.includes(e.categoryId) || branchIds.has(e.categoryId),
  );
  return direct ? direct.preset.group : null;
}

/** Collects category and descendant IDs belonging to the given product group plus active selections. */
export function getRelatedCategoryIds(
  group: ProductGroupId | null,
  categories: readonly Pick<CategoryResponse, 'id' | 'slug' | 'parentId'>[],
  selectedCategoryIds: readonly string[],
): Set<string> | null {
  if (!group) return null;
  const allowedSlugs = new Set(
    QUICK_PRODUCT_PRESETS.filter((p) => p.group === group).flatMap((p) => p.categorySlugs),
  );
  const ids = new Set<string>(selectedCategoryIds);
  for (const cat of categories) {
    if (allowedSlugs.has(cat.slug)) ids.add(cat.id);
  }
  let added = true;
  while (added) {
    added = false;
    for (const cat of categories) {
      if (cat.parentId && ids.has(cat.parentId) && !ids.has(cat.id)) {
        ids.add(cat.id);
        added = true;
      }
    }
  }
  return ids;
}
