import type { CategoryAttributeDto, CategoryResponse } from '@palnadu/contracts';

export interface CategoryTreeRow {
  category: CategoryResponse;
  depth: number;
  parentName: string | null;
}

export interface InheritedAttributeEntry {
  entry: CategoryAttributeDto;
  sourceCategoryName: string;
}

/** Returns [rootAncestor, ..., parent, category] safely without looping on cycles. */
export function getCategoryAncestorChain(
  categoryId: string,
  categories: CategoryResponse[],
): CategoryResponse[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const chain: CategoryResponse[] = [];
  const visited = new Set<string>();
  let curr = byId.get(categoryId);
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    chain.unshift(curr);
    curr = curr.parentId ? byId.get(curr.parentId) : undefined;
  }
  return chain;
}

export function collectCategoryBranchIds(
  selectedCategoryIds: string[],
  categories: CategoryResponse[],
): string[] {
  const ids = new Set<string>();
  for (const id of selectedCategoryIds) {
    const chain = getCategoryAncestorChain(id, categories);
    if (chain.length === 0) ids.add(id);
    else for (const cat of chain) ids.add(cat.id);
  }
  return Array.from(ids);
}

export function mergeCategoryAttributes(lists: CategoryAttributeDto[][]): CategoryAttributeDto[] {
  const map = new Map<string, CategoryAttributeDto>();
  for (const list of lists) {
    for (const item of list) {
      const existing = map.get(item.attributeId);
      if (!existing) {
        map.set(item.attributeId, { ...item });
      } else {
        existing.isRequired = existing.isRequired || item.isRequired;
        existing.sortOrder = Math.min(existing.sortOrder, item.sortOrder);
      }
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.attribute.name.localeCompare(b.attribute.name),
  );
}

/**
 * Resolves attributes for selected categories including inherited parent attributes.
 * Within a branch (parent -> child), explicit child mapping overrides parent flags/order.
 * Across sibling selected categories, stricter required flags win.
 */
export function resolveInheritedCategoryAttributes(
  selectedCategoryIds: string[],
  categories: CategoryResponse[],
  attrsByCategoryId: Map<string, CategoryAttributeDto[]>,
  extraAttrs: CategoryAttributeDto[] = [],
): CategoryAttributeDto[] {
  const branchLists: CategoryAttributeDto[][] = selectedCategoryIds.map((selectedId) => {
    const chain = getCategoryAncestorChain(selectedId, categories);
    const ids = chain.length > 0 ? chain.map((c) => c.id) : [selectedId];
    const resolved = new Map<string, CategoryAttributeDto>();
    for (const catId of ids) {
      for (const item of attrsByCategoryId.get(catId) ?? []) {
        resolved.set(item.attributeId, { ...item });
      }
    }
    return Array.from(resolved.values());
  });
  return mergeCategoryAttributes([...branchLists, extraAttrs]);
}

export function getInheritedParentAttributes(
  category: CategoryResponse,
  categories: CategoryResponse[],
  attrsByCategoryId: Map<string, CategoryAttributeDto[]>,
): InheritedAttributeEntry[] {
  const chain = getCategoryAncestorChain(category.id, categories).slice(0, -1);
  const byAttrId = new Map<string, InheritedAttributeEntry>();
  for (const ancestor of chain) {
    for (const entry of attrsByCategoryId.get(ancestor.id) ?? []) {
      byAttrId.set(entry.attributeId, { entry, sourceCategoryName: ancestor.name });
    }
  }
  return Array.from(byAttrId.values()).sort(
    (a, b) =>
      a.entry.sortOrder - b.entry.sortOrder ||
      a.entry.attribute.name.localeCompare(b.entry.attribute.name),
  );
}

export function buildCategoryTreeRows(categories: CategoryResponse[]): CategoryTreeRow[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const childrenMap = new Map<string, CategoryResponse[]>();
  const roots: CategoryResponse[] = [];

  for (const cat of categories) {
    if (cat.parentId && byId.has(cat.parentId)) {
      const list = childrenMap.get(cat.parentId) ?? [];
      list.push(cat);
      childrenMap.set(cat.parentId, list);
    } else {
      roots.push(cat);
    }
  }

  const byName = (a: CategoryResponse, b: CategoryResponse) => a.name.localeCompare(b.name);
  roots.sort(byName);
  for (const list of childrenMap.values()) list.sort(byName);

  const rows: CategoryTreeRow[] = [];
  const visited = new Set<string>();
  const visit = (cat: CategoryResponse, depth: number) => {
    if (visited.has(cat.id)) return;
    visited.add(cat.id);
    const parentName = cat.parentId ? (byId.get(cat.parentId)?.name ?? null) : null;
    rows.push({ category: cat, depth, parentName });
    for (const child of childrenMap.get(cat.id) ?? []) {
      visit(child, depth + 1);
    }
  };
  for (const root of roots) visit(root, 0);
  return rows;
}
