import { CANONICAL_PERMISSIONS, PERMISSION_GROUPS } from '@palnadu/contracts';

const ROUTE_PERMISSION_MAP: ReadonlyArray<{ prefix: string; permissions: readonly string[] }> = [
  { prefix: '/admin/quotations', permissions: PERMISSION_GROUPS.QUOTATIONS_READ },
  { prefix: '/admin/products', permissions: PERMISSION_GROUPS.CATALOGUE_READ },
  { prefix: '/admin/categories', permissions: PERMISSION_GROUPS.CATALOGUE_READ },
  { prefix: '/admin/brands', permissions: PERMISSION_GROUPS.CATALOGUE_READ },
  { prefix: '/admin/master-data', permissions: PERMISSION_GROUPS.CATALOGUE_READ },
  { prefix: '/admin/imports', permissions: PERMISSION_GROUPS.CATALOGUE_MANAGE },
  { prefix: '/admin/settings', permissions: PERMISSION_GROUPS.COMPANY_SETTINGS_READ },
  { prefix: '/admin/shops', permissions: PERMISSION_GROUPS.SHOP_READ },
  {
    prefix: '/admin/whatsapp',
    permissions: [
      CANONICAL_PERMISSIONS.QUOTATIONS_READ,
      CANONICAL_PERMISSIONS.QUOTATIONS_MANAGE,
      CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
      CANONICAL_PERMISSIONS.ADMIN_MANAGE,
    ],
  },
];

export function canAccessAdminPath(
  pathname: string,
  hasAnyPermission: (permissions: readonly string[]) => boolean,
): boolean {
  const matched = ROUTE_PERMISSION_MAP.find(
    (rule) => pathname === rule.prefix || pathname.startsWith(`${rule.prefix}/`),
  );
  if (!matched) return true;
  return hasAnyPermission(matched.permissions);
}
