import React from 'react';
import { CANONICAL_PERMISSIONS, PERMISSION_GROUPS } from '@palnadu/contracts';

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
  {
    name: 'Overview',
    href: '/admin',
    icon: ({ className }) => (
      <svg
        className={className}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
        />
      </svg>
    ),
  },
  {
    name: 'Quotations',
    href: '/admin/quotations',
    requiredPermission: CANONICAL_PERMISSIONS.QUOTATIONS_READ,
    allowedPermissions: PERMISSION_GROUPS.QUOTATIONS_READ,
    icon: ({ className }) => (
      <svg
        className={className}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
      </svg>
    ),
  },
  {
    name: 'Catalogue',
    href: '/admin/products',
    requiredPermission: CANONICAL_PERMISSIONS.CATALOGUE_READ,
    allowedPermissions: PERMISSION_GROUPS.CATALOGUE_READ,
    icon: ({ className }) => (
      <svg
        className={className}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
        />
      </svg>
    ),
  },
  {
    name: 'Shop & Branding',
    href: '/admin/settings',
    requiredPermission: CANONICAL_PERMISSIONS.SETTINGS_READ,
    allowedPermissions: PERMISSION_GROUPS.COMPANY_SETTINGS_READ,
    icon: ({ className }) => (
      <svg
        className={className}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
        />
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
        />
      </svg>
    ),
  },
  {
    name: 'Shops',
    href: '/admin/shops',
    requiredPermission: CANONICAL_PERMISSIONS.SHOP_MANAGE,
    allowedPermissions: PERMISSION_GROUPS.SHOP_READ,
    icon: ({ className }) => (
      <svg
        className={className}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 9l1-5h16l1 5M4 9v10a1 1 0 001 1h14a1 1 0 001-1V9M9 20v-6h6v6"
        />
      </svg>
    ),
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
    icon: ({ className }) => (
      <svg
        className={className}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>
    ),
  },
  {
    name: 'Account',
    href: '/admin/account',
    icon: ({ className }) => (
      <svg
        className={className}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
        />
      </svg>
    ),
  },
];
