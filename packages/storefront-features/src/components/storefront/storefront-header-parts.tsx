'use client';

import React from 'react';
import Link from 'next/link';
import { MobileNavDrawer } from '@palnadu/ui/mobile-nav-drawer';
import { isStorefrontNavActive, STOREFRONT_NAV_ITEMS } from './storefront-nav';

export function ShopMark({
  logoUrl,
  displayName,
}: {
  logoUrl?: string | null;
  displayName: string;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`${displayName} logo`}
        width={32}
        height={32}
        className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
      />
    );
  }
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
      {displayName.charAt(0).toUpperCase()}
    </span>
  );
}

export function StorefrontMobileMenu({
  open,
  displayName,
  pathname,
  itemCount,
  isMounted,
  href,
  onClose,
}: {
  open: boolean;
  displayName: string;
  pathname: string;
  itemCount: number;
  isMounted: boolean;
  href: (subPath: string) => string;
  onClose: () => void;
}) {
  return (
    <MobileNavDrawer open={open} title={displayName} onClose={onClose}>
      <nav aria-label="Mobile" className="flex flex-col gap-1">
        {STOREFRONT_NAV_ITEMS.map((item) => {
          const targetPath = href(item.subPath);
          const active = isStorefrontNavActive(pathname, targetPath, item.exact);
          const isBasketItem = item.subPath === '/basket';
          return (
            <Link
              key={item.subPath}
              href={targetPath}
              aria-current={active ? 'page' : undefined}
              onClick={onClose}
              className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-blue-50 font-semibold text-blue-700'
                  : 'text-slate-800 hover:bg-slate-100'
              }`}
            >
              <span>{item.mobileLabel ?? item.label}</span>
              {isBasketItem && isMounted && itemCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>
          );
        })}
        <Link
          href={href('/quotations#guest-profile')}
          onClick={onClose}
          className="flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100"
        >
          Profile (Guest)
        </Link>
      </nav>
    </MobileNavDrawer>
  );
}
