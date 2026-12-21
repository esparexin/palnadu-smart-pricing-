'use client';

import React from 'react';
import Link from 'next/link';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { useShop } from '../../context/shop-context';
import { STOREFRONT_NAV_ITEMS } from './storefront-nav';

export function StorefrontFooter({ address }: { address?: string }) {
  const { shop, displayName, href } = useShop();
  const displayAddress = shop?.registeredAddress || address;
  const contact = [shop?.contactPhone, shop?.contactEmail].filter(Boolean).join(' · ');

  return (
    <footer className="border-t border-line bg-surface-card">
      <div className="mx-auto max-w-7xl px-3 py-3 text-xs text-ink-muted sm:px-6 md:space-y-3 md:py-4 lg:px-8">
        <div className="hidden flex-col gap-3 md:flex md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-ink">{displayName}</p>
            {displayAddress && (
              <address className="not-italic text-ink-muted">{displayAddress}</address>
            )}
            {contact && <p className="text-ink-muted">{contact}</p>}
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {STOREFRONT_NAV_ITEMS.map((item) => (
              <Link
                key={item.subPath}
                href={href(item.subPath)}
                className="inline-flex min-h-[44px] items-center hover:text-accent focus:outline-none focus:underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center justify-between gap-2 text-ink-muted md:border-t md:border-line md:pt-3">
          <span className="truncate">
            &copy; {new Date().getFullYear()} {displayName}
            <span className="hidden md:inline">. Prices are shared via official quote.</span>
          </span>
          <a href="/" className="shrink-0 font-medium text-ink-muted hover:text-accent">
            <span className="hidden md:inline">Powered by </span>
            {SMARTQUOTE_BRAND.name}
          </a>
        </div>
      </div>
    </footer>
  );
}
