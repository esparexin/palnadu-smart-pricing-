'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useMobileKeyboardOpen } from '@palnadu/ui/mobile-action-bar';
import { useBasket } from '../../context/basket-context';
import { useShop } from '../../context/shop-context';
import {
  resolveBottomNavActiveKey,
  STOREFRONT_BOTTOM_NAV_ITEMS,
  type StorefrontNavKey,
} from './storefront-nav';

const TAB_ICONS: Record<StorefrontNavKey, React.ReactNode> = {
  home: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.75}
      d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6h-6v6H4a1 1 0 01-1-1v-9.5z"
    />
  ),
  basket: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.75}
      d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
    />
  ),
  quotations: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.75}
      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
    />
  ),
  profile: (
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.75}
      d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
    />
  ),
};

/**
 * Persistent 4-tab mobile bottom navigation (`Home | Quote Cart | My Quotes | Profile`),
 * hidden on tablet/desktop and suspended while a mobile keyboard is active.
 */
export function StorefrontBottomNav() {
  const pathname = usePathname() || '';
  const { href } = useShop();
  const { itemCount, isMounted } = useBasket();
  const keyboardOpen = useMobileKeyboardOpen(true);

  if (keyboardOpen) return null;

  const activeKey = resolveBottomNavActiveKey(pathname, href);

  return (
    <nav
      aria-label="Storefront navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface-card pb-[env(safe-area-inset-bottom,0px)] md:hidden print:hidden"
    >
      <ul className="grid grid-cols-4">
        {STOREFRONT_BOTTOM_NAV_ITEMS.map((item) => {
          const active = activeKey === item.key;
          const isCart = item.key === 'basket';
          const countVisible = isCart && isMounted && itemCount > 0;
          return (
            <li key={item.key}>
              <Link
                href={href(item.subPath)}
                aria-current={active ? 'page' : undefined}
                aria-label={countVisible ? `Quote Cart (${itemCount} items)` : undefined}
                className={`sq-press relative flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-center text-[11px] leading-tight transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-focus ${
                  active ? 'font-semibold text-accent' : 'font-medium text-ink-muted hover:text-ink'
                }`}
              >
                <span className="relative inline-flex shrink-0">
                  <svg
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    {TAB_ICONS[item.key]}
                  </svg>
                  {countVisible && (
                    <span className="sq-tabular absolute -right-2.5 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
                      {itemCount}
                    </span>
                  )}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
