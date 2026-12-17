import {
  collectCategoryBranchIds,
  getCategoryAncestorChain,
  type CategoryAttributeDto,
  type CategoryResponse,
} from '@palnadu/contracts';

export { collectCategoryBranchIds, getCategoryAncestorChain };

export interface CategoryTreeRow {
  category: CategoryResponse;
  depth: number;
  parentName: string | null;
}

export interface InheritedAttributeEntry {
  entry: CategoryAttributeDto;
  sourceCategoryName: string;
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
  const childrenMap = new Map<string | null, CategoryResponse[]>();
  for (const c of categories) {
    const key = c.parentId && byId.has(c.parentId) ? c.parentId : null;
    const list = childrenMap.get(key) ?? [];
    list.push(c);
    childrenMap.set(key, list);
  }
  for (const list of childrenMap.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }

  const rows: CategoryTreeRow[] = [];
  const visited = new Set<string>();
  const visit = (parentId: string | null, depth: number) => {
    for (const cat of childrenMap.get(parentId) ?? []) {
      if (visited.has(cat.id)) continue;
      visited.add(cat.id);
      rows.push({
        category: cat,
        depth,
        parentName: cat.parentId ? (byId.get(cat.parentId)?.name ?? null) : null,
      });
      visit(cat.id, depth + 1);
    }
  };
  visit(null, 0);
  for (const cat of categories) {
    if (!visited.has(cat.id)) {
      rows.push({ category: cat, depth: 0, parentName: null });
    }
  }
  return rows;
}
