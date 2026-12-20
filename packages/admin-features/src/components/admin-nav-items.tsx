import React from 'react';
import { CANONICAL_PERMISSIONS, PERMISSION_GROUPS } from '@palnadu/contracts';
import {
  AccountIcon,
  CatalogueIcon,
  OverviewIcon,
  QuotationsIcon,
  SettingsIcon,
  ShopsIcon,
  WhatsAppIcon,
} from './admin-nav-icons';

export interface CatalogueTabItem {
  label: string;
  href: string;
  allowedPermissions: readonly string[];
}

export const CATALOGUE_TAB_ITEMS: readonly CatalogueTabItem[] = [
  {
    label: 'Products',
    href: '/admin/products',
    allowedPermissions: PERMISSION_GROUPS.CATALOGUE_READ,
  },
  {
    label: 'Categories',
    href: '/admin/categories',
    allowedPermissions: PERMISSION_GROUPS.CATALOGUE_READ,
  },
  { label: 'Brands', href: '/admin/brands', allowedPermissions: PERMISSION_GROUPS.CATALOGUE_READ },
  {
    label: 'Specs & Units',
    href: '/admin/master-data',
    allowedPermissions: PERMISSION_GROUPS.CATALOGUE_READ,
  },
  {
    label: 'Import / Export',
    href: '/admin/imports',
    allowedPermissions: PERMISSION_GROUPS.CATALOGUE_MANAGE,
  },
];

export function isCataloguePath(pathname: string): boolean {
  return CATALOGUE_TAB_ITEMS.some((tab) => pathname.startsWith(tab.href));
}

export interface NavItem {
  name: string;
  href: string;
  requiredPermission?: string;
  allowedPermissions?: readonly string[];
  hidden?: boolean;
  icon: (props: { className?: string }) => React.JSX.Element;
}

export const NAV_ITEMS: NavItem[] = [
  { name: 'Overview', href: '/admin', icon: OverviewIcon },
  {
    name: 'Quotations',
    href: '/admin/quotations',
    requiredPermission: CANONICAL_PERMISSIONS.QUOTATIONS_READ,
    allowedPermissions: PERMISSION_GROUPS.QUOTATIONS_READ,
    icon: QuotationsIcon,
  },
  {
    name: 'Catalogue',
    href: '/admin/products',
    requiredPermission: CANONICAL_PERMISSIONS.CATALOGUE_READ,
    allowedPermissions: PERMISSION_GROUPS.CATALOGUE_READ,
    icon: CatalogueIcon,
  },
  {
    name: 'Shop & Branding',
    href: '/admin/settings',
    requiredPermission: CANONICAL_PERMISSIONS.SETTINGS_READ,
    allowedPermissions: PERMISSION_GROUPS.COMPANY_SETTINGS_READ,
    icon: SettingsIcon,
  },
  {
    name: 'Shops',
    href: '/admin/shops',
    requiredPermission: CANONICAL_PERMISSIONS.SHOP_MANAGE,
    allowedPermissions: PERMISSION_GROUPS.SHOP_READ,
    icon: ShopsIcon,
  },
  {
    name: 'WhatsApp',
    href: '/admin/whatsapp',
    requiredPermission: CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
    allowedPermissions: [
      CANONICAL_PERMISSIONS.QUOTATIONS_READ,
      CANONICAL_PERMISSIONS.QUOTATIONS_MANAGE,
      CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
      CANONICAL_PERMISSIONS.ADMIN_MANAGE,
    ],
    icon: WhatsAppIcon,
  },
  { name: 'Account', href: '/admin/account', icon: AccountIcon },
];
