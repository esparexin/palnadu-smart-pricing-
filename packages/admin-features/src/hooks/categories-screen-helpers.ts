import type { CategoryResponse } from '@palnadu/contracts';

export type CategoryViewTab = 'active' | 'global' | 'archived';

export function collectDescendantIds(
  categories: readonly CategoryResponse[],
  rootId: string,
): string[] {
  const byParent = new Map<string, string[]>();
  for (const c of categories) {
    if (!c.parentId) continue;
    const list = byParent.get(c.parentId) ?? [];
    list.push(c.id);
    byParent.set(c.parentId, list);
  }
  const result = [rootId];
  const queue = [rootId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const childId of byParent.get(curr) ?? []) {
      if (!result.includes(childId)) {
        result.push(childId);
        queue.push(childId);
      }
    }
  }
  return result;
}

export function filterCategoriesByTab(
  categories: readonly CategoryResponse[],
  viewTab: CategoryViewTab,
): CategoryResponse[] {
  if (viewTab === 'archived') {
    return categories.filter((c) => c.status === 'archived');
  }
  if (viewTab === 'global') {
    return categories.filter((c) => c.scope === 'global' && (c.status ?? 'active') === 'active');
  }
  return categories.filter((c) => (c.status ?? 'active') === 'active');
}

export function toggleCategoryBranchIds(
  prevIds: readonly string[],
  categories: readonly CategoryResponse[],
  catId: string,
): string[] {
  const active = categories.filter((c) => (c.status ?? 'active') === 'active');
  const branchIds = collectDescendantIds(active, catId);
  const next = new Set(prevIds);
  const currentlyEnabled = next.has(catId);
  for (const id of branchIds) {
    if (currentlyEnabled) next.delete(id);
    else next.add(id);
  }
  return Array.from(next);
}

export function haveIdsChanged(
  currentIds: readonly string[],
  savedIds: readonly string[],
): boolean {
  if (currentIds.length !== savedIds.length) return true;
  const saved = new Set(savedIds);
  return currentIds.some((id) => !saved.has(id));
}
