'use client';

import React from 'react';
import Link from 'next/link';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { PRICING_DISCLOSURES } from '@palnadu/contracts/pricing-disclosures';
import { useShop } from '../../context/shop-context';

export function StorefrontFooter({ address }: { address?: string }) {
  const { shop, displayName, href } = useShop();
  const displayAddress = shop?.registeredAddress || address;

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <h3 className="text-sm font-semibold tracking-wider text-slate-900 uppercase">
              {displayName}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Browse our product catalogue and add items to your quote basket for custom pricing and
              volume quotations.
            </p>
            {displayAddress && (
              <address className="mt-2 not-italic text-sm text-slate-600">{displayAddress}</address>
            )}
            {(shop?.contactPhone || shop?.contactEmail) && (
              <p className="mt-1 text-xs text-slate-500">
                {[shop.contactPhone, shop.contactEmail].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold tracking-wider text-slate-900 uppercase">
              Navigation
            </h3>
            <ul className="mt-2 space-y-2">
              <li>
                <Link
                  href={href('/')}
                  className="text-sm text-slate-600 hover:text-blue-600 focus:outline-none focus:underline"
                >
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href={href('/categories')}
                  className="text-sm text-slate-600 hover:text-blue-600 focus:outline-none focus:underline"
                >
                  Categories
                </Link>
              </li>
              <li>
                <Link
                  href={href('/basket')}
                  className="text-sm text-slate-600 hover:text-blue-600 focus:outline-none focus:underline"
                >
                  Quote Basket
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold tracking-wider text-slate-900 uppercase">
              Pricing Transparency
            </h3>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              {PRICING_DISCLOSURES.PRIMARY}
            </p>
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-6 text-center text-xs text-slate-500 sm:flex-row">
          <span>
            &copy; {new Date().getFullYear()} {displayName}. All rights reserved.
          </span>
          <a href="/" className="font-medium text-slate-600 hover:text-emerald-700">
            {SMARTQUOTE_BRAND.fullTitle}
          </a>
        </div>
      </div>
    </footer>
  );
}
