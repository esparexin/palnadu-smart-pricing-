'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../../context/auth-context';
import { CATALOGUE_TAB_ITEMS, isCataloguePath } from '../admin-nav-items';

export function CatalogueTabs() {
  const pathname = usePathname();
  const { hasAnyPermission } = useAuth();
  if (!isCataloguePath(pathname)) return null;

  const visibleTabs = CATALOGUE_TAB_ITEMS.filter((tab) => hasAnyPermission(tab.allowedPermissions));
  if (visibleTabs.length === 0) return null;

  return (
    <nav
      aria-label="Catalogue sections"
      className="mb-5 flex flex-wrap items-center gap-2 border-b border-line pb-3"
    >
      {visibleTabs.map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`touch-target inline-flex shrink-0 items-center rounded-lg px-3.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
              active
                ? 'bg-accent text-white shadow-sm'
                : 'border border-line bg-surface-card text-ink hover:bg-surface'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
