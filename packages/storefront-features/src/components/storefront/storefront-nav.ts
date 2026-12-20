export interface StorefrontNavItem {
  label: string;
  mobileLabel?: string;
  subPath: '/' | '/categories' | '/quotations' | '/basket';
  exact?: boolean;
}

/**
 * Single source of truth for storefront navigation links across header,
 * mobile drawer, and footer.
 */
export const STOREFRONT_NAV_ITEMS: readonly StorefrontNavItem[] = [
  { label: 'Products', subPath: '/', exact: true },
  { label: 'Categories', subPath: '/categories' },
  { label: 'Quotations', subPath: '/quotations' },
  { label: 'Quote Cart', mobileLabel: 'Quote Cart', subPath: '/basket' },
];

export function isStorefrontNavActive(pathname: string, target: string, exact = false): boolean {
  return exact ? pathname === target || pathname === `${target}/` : pathname.startsWith(target);
}
