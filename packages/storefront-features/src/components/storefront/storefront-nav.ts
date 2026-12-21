export type StorefrontNavKey = 'home' | 'basket' | 'quotations' | 'profile';

export interface StorefrontNavItem {
  key: 'home' | 'products' | 'quotations' | 'basket';
  label: string;
  subPath: '/' | '/?view=all' | '/quotations' | '/basket';
  exact?: boolean;
}

export interface StorefrontBottomNavItem {
  key: StorefrontNavKey;
  label: string;
  subPath: '/' | '/basket' | '/quotations' | '/profile';
}

/** Single source of truth for storefront desktop header and footer navigation links. */
export const STOREFRONT_NAV_ITEMS: readonly StorefrontNavItem[] = [
  { key: 'home', label: 'Home', subPath: '/', exact: true },
  { key: 'products', label: 'Products', subPath: '/?view=all' },
  { key: 'quotations', label: 'My Quotes', subPath: '/quotations' },
  { key: 'basket', label: 'Quote Cart', subPath: '/basket' },
];

/** Single source of truth for 4 evenly aligned mobile bottom-navigation destinations. */
export const STOREFRONT_BOTTOM_NAV_ITEMS: readonly StorefrontBottomNavItem[] = [
  { key: 'home', label: 'Home', subPath: '/' },
  { key: 'basket', label: 'Quote Cart', subPath: '/basket' },
  { key: 'quotations', label: 'My Quotes', subPath: '/quotations' },
  { key: 'profile', label: 'Profile', subPath: '/profile' },
];

function normalizeRoutePath(path: string): string {
  const base = path.split('?')[0] ?? path;
  return base.length > 1 ? base.replace(/\/+$/, '') : base;
}

export function isStorefrontNavActive(pathname: string, target: string, exact = false): boolean {
  const normalizedPath = normalizeRoutePath(pathname);
  const normalizedTarget = normalizeRoutePath(target);
  return exact ? normalizedPath === normalizedTarget : normalizedPath.startsWith(normalizedTarget);
}

/** Resolves desktop primary nav active state across Discovery Home (`/`) and Listing/Products routes. */
export function isStorefrontPrimaryNavItemActive(
  item: StorefrontNavItem,
  pathname: string,
  targetPath: string,
  isListing: boolean,
): boolean {
  const basePath = targetPath.split('?')[0] ?? targetPath;
  const homeBase = item.key === 'products' ? basePath : targetPath;
  if (item.key === 'home') {
    return isStorefrontNavActive(pathname, basePath, true) && !isListing;
  }
  if (item.key === 'products') {
    return (
      (isStorefrontNavActive(pathname, homeBase, true) && isListing) ||
      pathname.startsWith(`${homeBase === '/' ? '' : homeBase}/products`) ||
      pathname.startsWith(`${homeBase === '/' ? '' : homeBase}/categories`)
    );
  }
  return isStorefrontNavActive(pathname, basePath, item.exact);
}

/** Resolves the active bottom-navigation tab key using pathname. */
export function resolveBottomNavActiveKey(
  pathname: string,
  _hashOrHref: string | ((subPath: string) => string),
  maybeHref?: (subPath: string) => string,
): StorefrontNavKey | null {
  const href = typeof _hashOrHref === 'function' ? _hashOrHref : maybeHref!;
  if (isStorefrontNavActive(pathname, href('/basket'))) return 'basket';
  if (isStorefrontNavActive(pathname, href('/profile'))) return 'profile';
  if (isStorefrontNavActive(pathname, href('/quotations'))) return 'quotations';
  if (
    isStorefrontNavActive(pathname, href('/'), true) ||
    isStorefrontNavActive(pathname, href('/products')) ||
    isStorefrontNavActive(pathname, href('/categories'))
  ) {
    return 'home';
  }
  return null;
}
