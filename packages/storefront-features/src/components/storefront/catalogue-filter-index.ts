import type { CategoryResponse } from '@palnadu/contracts';

export interface CategoryTreeIndex {
  roots: CategoryResponse[];
  childrenByParent: Map<string, CategoryResponse[]>;
  descendantsById: Map<string, Set<string>>;
  ancestorsBySlug: Map<string, string[]>;
}

function collectDescendants(
  id: string,
  childrenByParent: Map<string, CategoryResponse[]>,
  out: Set<string>,
): void {
  for (const child of childrenByParent.get(id) ?? []) {
    out.add(child.id);
    collectDescendants(child.id, childrenByParent, out);
  }
}

/** Builds parent-child lookup, recursive descendant sets, and ancestor chains for arbitrary depth. */
export function buildCategoryTreeIndex(categories: CategoryResponse[]): CategoryTreeIndex {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const childrenByParent = new Map<string, CategoryResponse[]>();
  const roots: CategoryResponse[] = [];
  for (const cat of categories) {
    if (!cat.parentId || !byId.has(cat.parentId)) roots.push(cat);
    else {
      const list = childrenByParent.get(cat.parentId) ?? [];
      list.push(cat);
      childrenByParent.set(cat.parentId, list);
    }
  }
  const descendantsById = new Map<string, Set<string>>();
  for (const cat of categories) {
    const desc = new Set<string>();
    collectDescendants(cat.id, childrenByParent, desc);
    descendantsById.set(cat.id, desc);
  }
  const ancestorsBySlug = new Map<string, string[]>();
  for (const cat of categories) {
    const chain: string[] = [];
    let cur: CategoryResponse | undefined = cat;
    const seen = new Set<string>();
    while (cur?.parentId && byId.has(cur.parentId) && !seen.has(cur.parentId)) {
      seen.add(cur.parentId);
      chain.push(cur.parentId);
      cur = byId.get(cur.parentId);
    }
    ancestorsBySlug.set(cat.slug, chain);
  }
  return { roots, childrenByParent, descendantsById, ancestorsBySlug };
}
