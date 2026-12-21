'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { parseStorefrontCatalogueRouteState } from '@palnadu/contracts';
import { useBasket } from '../../context/basket-context';
import { STOREFRONT_URL_CHANGE_EVENT } from '../../context/search-context';
import { useShop } from '../../context/shop-context';
import { StorefrontBottomNav } from './storefront-bottom-nav';
import { StorefrontHeaderActions } from './storefront-header-actions';
import { ShopMark, StorefrontSecondaryDrawer } from './storefront-header-parts';
import { StorefrontHeaderSearch } from './storefront-header-search';
import {
  isStorefrontNavActive,
  isStorefrontPrimaryNavItemActive,
  STOREFRONT_NAV_ITEMS,
} from './storefront-nav';

export function StorefrontHeader({
  catalogue: _catalogue = false,
  searchAccessory,
}: {
  catalogue?: boolean;
  searchAccessory?: React.ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isListing, setIsListing] = useState(false);
  const { itemCount, isMounted } = useBasket();
  const { shop, displayName, href } = useShop();
  const pathname = usePathname() || '';

  useEffect(() => {
    const sync = () => {
      setIsListing(
        parseStorefrontCatalogueRouteState(new URLSearchParams(window.location.search)).isListing,
      );
    };
    sync();
    window.addEventListener('popstate', sync);
    window.addEventListener(STOREFRONT_URL_CHANGE_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(STOREFRONT_URL_CHANGE_EVENT, sync);
    };
  }, [pathname]);

  const homePath = href('/');
  const basketPath = href('/basket');
  const isBasket = isStorefrontNavActive(pathname, basketPath);
  const isProfile = isStorefrontNavActive(pathname, href('/profile'));
  const primaryItems = STOREFRONT_NAV_ITEMS.filter((item) => item.subPath !== '/basket');

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <header
        style={{ backgroundColor: 'var(--sq-card, #ffffff)' }}
        className="sq-header-scroll sticky top-0 z-40 border-b border-line bg-surface-card"
      >
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-x-2 md:h-14 md:flex-nowrap md:gap-6">
            <div className="flex min-w-0 items-center gap-6">
              <Link
                href={homePath}
                className="flex h-13 min-h-[52px] min-w-0 items-center gap-2 rounded text-sm font-bold tracking-tight text-ink hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus sm:text-base md:h-14"
              >
                <ShopMark logoUrl={shop?.logoUrl} displayName={displayName} />
                <span className="truncate">{displayName}</span>
              </Link>

              <nav aria-label="Primary" className="hidden shrink-0 items-center gap-5 md:flex">
                {primaryItems.map((item) => {
                  const targetPath = href(item.subPath);
                  const active = isStorefrontPrimaryNavItemActive(
                    item,
                    pathname,
                    targetPath,
                    isListing,
                  );
                  return (
                    <Link
                      key={item.key}
                      href={targetPath}
                      aria-current={active ? 'page' : undefined}
                      className={`inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                        active
                          ? 'border-accent font-semibold text-accent'
                          : 'border-transparent font-medium text-ink-muted hover:text-ink'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="order-last flex w-full basis-full items-center gap-2 pb-2 md:hidden">
              <StorefrontHeaderSearch className="min-w-0 flex-1" />
              {searchAccessory}
            </div>

            <StorefrontHeaderActions
              basketPath={basketPath}
              isBasket={isBasket}
              isProfile={isProfile}
              isMounted={isMounted}
              itemCount={itemCount}
              menuOpen={menuOpen}
              href={href}
              onOpenMenu={() => setMenuOpen(true)}
            />
          </div>
        </div>
      </header>

      <StorefrontSecondaryDrawer
        open={menuOpen}
        shop={shop}
        displayName={displayName}
        onClose={() => setMenuOpen(false)}
      />

      <StorefrontBottomNav />
    </>
  );
}
