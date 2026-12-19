'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MobileNavDrawer } from '@palnadu/ui/mobile-nav-drawer';
import { useBasket } from '../../context/basket-context';
import { useShop } from '../../context/shop-context';
import { isStorefrontNavActive, STOREFRONT_NAV_ITEMS } from './storefront-nav';

function ShopMark({ logoUrl, displayName }: { logoUrl?: string | null; displayName: string }) {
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

export function StorefrontHeader({ catalogue = false }: { catalogue?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { itemCount, isMounted } = useBasket();
  const { shop, displayName, href } = useShop();
  const pathname = usePathname() || '';
  const router = useRouter();

  const homePath = href('/');
  const basketPath = href('/basket');
  const isBasket = isStorefrontNavActive(pathname, basketPath);
  const primaryItems = STOREFRONT_NAV_ITEMS.filter((item) => item.subPath !== '/basket');

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-6 lg:px-8">
          <Link
            href={homePath}
            className="flex min-h-[44px] min-w-0 items-center gap-2 rounded text-base font-bold tracking-tight text-slate-900 hover:text-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:text-lg"
          >
            <ShopMark logoUrl={shop?.logoUrl} displayName={displayName} />
            <span className="truncate">{displayName}</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-5 md:flex">
            {primaryItems.map((item) => {
              const targetPath = href(item.subPath);
              const active = isStorefrontNavActive(pathname, targetPath, item.exact);
              return (
                <Link
                  key={item.subPath}
                  href={targetPath}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                    active
                      ? 'border-blue-600 font-semibold text-blue-700'
                      : 'border-transparent font-medium text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {!catalogue && (
              <button
                type="button"
                onClick={() => router.push(href('/?focus=search'))}
                aria-label="Search products"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 md:hidden"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </button>
            )}

            <Link
              href={href('/quotations#guest-profile')}
              className="hidden min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:inline-flex sm:text-sm"
            >
              <svg
                className="h-4 w-4 text-slate-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <span>Profile (Guest)</span>
            </Link>

            <Link
              href={basketPath}
              aria-current={isBasket ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                isBasket
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-400 hover:bg-blue-50/50'
              }`}
            >
              <svg
                className="h-4 w-4 text-slate-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
                />
              </svg>
              <span>Quote Cart</span>
              {isMounted && itemCount > 0 && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-label="Open navigation menu"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 md:hidden"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <MobileNavDrawer open={menuOpen} title={displayName} onClose={() => setMenuOpen(false)}>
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
                onClick={() => setMenuOpen(false)}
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
            onClick={() => setMenuOpen(false)}
            className="flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-100"
          >
            Profile (Guest)
          </Link>
        </nav>
      </MobileNavDrawer>
    </>
  );
}
