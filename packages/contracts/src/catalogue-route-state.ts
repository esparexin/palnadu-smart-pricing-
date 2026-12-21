import { PublicProductSortSchema, SlugSchema, type PublicProductSort } from './catalogue.js';
import { encodeSpecFilters, parseSpecFilters } from './catalogue-facets.js';

export const PUBLIC_SORT_OPTIONS: readonly { value: PublicProductSort; label: string }[] = [
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
  { value: 'newest', label: 'Newest First' },
] as const;

export interface StorefrontCatalogueRouteState {
  isListing: boolean;
  viewAll: boolean;
  q: string;
  category: string;
  brand: string;
  specs: string;
  sort?: PublicProductSort;
  page: number;
}

type RawParams = URLSearchParams | Record<string, string | string[] | undefined> | undefined | null;

function readParam(params: RawParams, key: string): string {
  if (!params) return '';
  if (params instanceof URLSearchParams) return params.get(key) ?? '';
  const val = params[key];
  return Array.isArray(val) ? (val[0] ?? '') : (val ?? '');
}

function parseOptionalSlug(raw: string): string {
  const parsed = SlugSchema.safeParse(raw);
  return parsed.success ? parsed.data : '';
}

function parsePositivePage(raw: string): number {
  const n = Number(raw);
  return Number.isInteger(n) && n >= 1 ? n : 1;
}

/**
 * Single validated parser separating bare Discovery Home from Contextual Product Listing
 * across both Next.js SSR `searchParams` and client `URLSearchParams`.
 */
export function parseStorefrontCatalogueRouteState(
  params: RawParams,
): StorefrontCatalogueRouteState {
  const qRaw = readParam(params, 'q').trim().slice(0, 100);
  const category = parseOptionalSlug(
    readParam(params, 'category') || readParam(params, 'categorySlug'),
  );
  const brand = parseOptionalSlug(readParam(params, 'brand'));
  const specs = encodeSpecFilters(parseSpecFilters(readParam(params, 'specs'))) ?? '';
  const sortParsed = PublicProductSortSchema.safeParse(readParam(params, 'sort').trim());
  const sort = sortParsed.success ? sortParsed.data : undefined;
  const viewAll = readParam(params, 'view').trim().toLowerCase() === 'all';
  const page = parsePositivePage(readParam(params, 'page').trim());
  const isListing = Boolean(viewAll || qRaw || category || brand || specs || sort);

  return {
    isListing,
    viewAll,
    q: qRaw,
    category,
    brand,
    specs,
    sort,
    page,
  };
}
