'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useBasket } from '../../context/basket-context';
import { useShop } from '../../context/shop-context';

export function StorefrontHeader({ catalogue = false }: { catalogue?: boolean }) {
  const { itemCount, isMounted } = useBasket();
  const { shop, displayName, href } = useShop();
  const pathname = usePathname() || '';
  const router = useRouter();

  const homePath = href('/');
  const categoriesPath = href('/categories');
  const quotationsPath = href('/quotations');
  const basketPath = href('/basket');

  const isHome = pathname === homePath || pathname === `${homePath}/`;
  const isCategories = pathname.startsWith(categoriesPath);
  const isQuotations = pathname.startsWith(quotationsPath);
  const isBasket = pathname.startsWith(basketPath);

  const navLinkClass = (active: boolean) =>
    `inline-flex min-h-[40px] md:min-h-[44px] items-center border-b-2 px-1.5 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-t ${
      active
        ? 'border-blue-600 font-semibold text-blue-700'
        : 'border-transparent font-medium text-slate-600 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-3 py-2 sm:px-6 lg:px-8">
        <Link
          href={homePath}
          className="flex min-h-[44px] min-w-0 max-w-[65%] sm:max-w-none items-center gap-2 rounded text-base font-bold tracking-tight text-slate-900 hover:text-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:text-lg"
        >
          {shop?.logoUrl ? (
            <img
              src={shop.logoUrl}
              alt={`${displayName} logo`}
              width={32}
              height={32}
              className="h-8 w-8 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
            />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
              {displayName.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="truncate">{displayName}</span>
        </Link>

        {/* Primary actions: Search (when off-catalogue) & Basket on mobile; inline nav + Basket on desktop */}
        <div className="flex items-center gap-2 md:order-3">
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
            href={basketPath}
            aria-current={isBasket ? 'page' : undefined}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              isBasket
                ? 'border-blue-600 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-400 hover:bg-blue-50/50'
            }`}
          >
            <span>Basket</span>
            {isMounted && itemCount > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-blue-600 px-1.5 text-xs font-bold text-white">
                {itemCount}
              </span>
            )}
          </Link>
        </div>

        {/* Single semantic navigation landmark across mobile & desktop */}
        <nav
          aria-label="Primary"
          className="flex w-full items-center gap-4 border-t border-slate-100 pt-1 md:order-2 md:w-auto md:border-t-0 md:pt-0 lg:gap-6"
        >
          <Link
            href={homePath}
            aria-current={isHome ? 'page' : undefined}
            className={navLinkClass(isHome)}
          >
            Products
          </Link>
          <Link
            href={categoriesPath}
            aria-current={isCategories ? 'page' : undefined}
            className={navLinkClass(isCategories)}
          >
            Categories
          </Link>
          <Link
            href={quotationsPath}
            aria-current={isQuotations ? 'page' : undefined}
            className={navLinkClass(isQuotations)}
          >
            Quotations
          </Link>
        </nav>
      </div>
    </header>
  );
}
