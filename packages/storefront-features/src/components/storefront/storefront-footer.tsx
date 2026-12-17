'use client';

import React from 'react';
import Link from 'next/link';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { useShop } from '../../context/shop-context';

export function StorefrontFooter({ address }: { address?: string }) {
  const { shop, displayName, href } = useShop();
  const displayAddress = shop?.registeredAddress || address;
  const contact = [shop?.contactPhone, shop?.contactEmail].filter(Boolean).join(' · ');

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl space-y-3 px-3 py-5 text-xs text-slate-600 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">{displayName}</p>
            {displayAddress && (
              <address className="not-italic text-slate-600">{displayAddress}</address>
            )}
            {contact && <p className="text-slate-500">{contact}</p>}
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <Link
              href={href('/')}
              className="hover:text-blue-600 focus:outline-none focus:underline"
            >
              Products
            </Link>
            <Link
              href={href('/categories')}
              className="hover:text-blue-600 focus:outline-none focus:underline"
            >
              Categories
            </Link>
            <Link
              href={href('/quotations')}
              className="hover:text-blue-600 focus:outline-none focus:underline"
            >
              Quotations
            </Link>
            <Link
              href={href('/basket')}
              className="hover:text-blue-600 focus:outline-none focus:underline"
            >
              Basket
            </Link>
          </nav>
        </div>

        <div className="flex flex-col gap-1 border-t border-slate-100 pt-3 text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <span>
            &copy; {new Date().getFullYear()} {displayName}. Prices are shared via official quote.
          </span>
          <a href="/" className="font-medium text-slate-600 hover:text-emerald-700">
            Powered by {SMARTQUOTE_BRAND.name}
          </a>
        </div>
      </div>
    </footer>
  );
}
