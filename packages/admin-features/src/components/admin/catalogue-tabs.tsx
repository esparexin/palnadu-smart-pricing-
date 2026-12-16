'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const CATALOGUE_TABS = [
  { label: 'Products', href: '/admin/products' },
  { label: 'Categories', href: '/admin/categories' },
  { label: 'Brands', href: '/admin/brands' },
  { label: 'Specs & Units', href: '/admin/master-data' },
  { label: 'Import / Export', href: '/admin/imports' },
] as const;

export function CatalogueTabs() {
  const pathname = usePathname();
  const isCatalogueSection = CATALOGUE_TABS.some((tab) => pathname.startsWith(tab.href));
  if (!isCatalogueSection) return null;

  return (
    <nav
      aria-label="Catalogue sections"
      className="mb-5 flex items-center gap-2 overflow-x-auto border-b border-slate-200 pb-3"
    >
      {CATALOGUE_TABS.map((tab) => {
        const active = pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={`touch-target inline-flex shrink-0 items-center rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              active
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
