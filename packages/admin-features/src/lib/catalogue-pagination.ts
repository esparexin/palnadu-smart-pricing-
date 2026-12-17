export interface PaginatedList<T> {
  items: T[];
  total: number;
}

const DEFAULT_PAGE_SIZE = 100;

/** Fetches every page of a paginated catalogue/master-data endpoint without truncating at the first page. */
export async function fetchAllPaginated<T>(
  fetchPage: (offset: number, limit: number) => Promise<PaginatedList<T>>,
  pageSize = DEFAULT_PAGE_SIZE,
): Promise<T[]> {
  const first = await fetchPage(0, pageSize);
  if (first.total <= first.items.length || first.items.length === 0) {
    return first.items;
  }

  const items = [...first.items];
  for (let offset = items.length; offset < first.total; offset += pageSize) {
    const page = await fetchPage(offset, pageSize);
    if (page.items.length === 0) break;
    items.push(...page.items);
  }
  return items;
}
