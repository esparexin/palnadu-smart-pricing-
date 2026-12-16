'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { buildShopStorefrontPath, CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import { useAuth } from '../context/auth-context';
import { NAV_ITEMS, type NavItem } from './admin-nav-items';

export type { NavItem };

export interface AdminNavProps {
  onItemClick?: () => void;
  showMobileStorefront?: boolean;
}

export function AdminNav({ onItemClick, showMobileStorefront = false }: AdminNavProps) {
  const pathname = usePathname();
  const { hasPermission, activeShop } = useAuth();

  const visibleItems = NAV_ITEMS.filter((item) => {
    if (item.hidden) return false;
    if (item.allowedPermissions?.length) {
      return item.allowedPermissions.some((perm) => hasPermission(perm));
    }
    if (!item.requiredPermission) return true;
    return (
      hasPermission(item.requiredPermission) || hasPermission(CANONICAL_PERMISSIONS.ADMIN_MANAGE)
    );
  });

  return (
    <nav aria-label="Admin Navigation" className="space-y-1">
      {showMobileStorefront && activeShop && (
        <a
          href={buildShopStorefrontPath(activeShop.slug)}
          onClick={onItemClick}
          className="touch-target mb-3 flex w-full items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
        >
          <span className="truncate">Open {activeShop.tradingName || activeShop.name}</span>
          <span aria-hidden="true" className="shrink-0 pl-2">
            &rarr;
          </span>
        </a>
      )}
      {visibleItems.map((item) => {
        const isActive =
          item.href === '/admin'
            ? pathname === '/admin'
            : item.href === '/admin/products'
              ? [
                  '/admin/products',
                  '/admin/categories',
                  '/admin/brands',
                  '/admin/master-data',
                  '/admin/imports',
                ].some((p) => pathname.startsWith(p))
              : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onItemClick}
            aria-current={isActive ? 'page' : undefined}
            className={`touch-target group flex w-full items-center gap-3 rounded-md px-3 py-2.5 font-medium text-sm transition-colors ${
              isActive
                ? 'bg-emerald-50 text-emerald-800 font-semibold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <item.icon
              className={`h-5 w-5 shrink-0 transition-colors ${
                isActive ? 'text-emerald-600' : 'text-slate-400 group-hover:text-slate-600'
              }`}
            />
            <span>{item.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
