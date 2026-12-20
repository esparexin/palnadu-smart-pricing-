'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useBasket } from '../../context/basket-context';
import { useShop } from '../../context/shop-context';
import { StorefrontHeaderActions } from './storefront-header-actions';
import { ShopMark, StorefrontMobileMenu } from './storefront-header-parts';
import { isStorefrontNavActive, STOREFRONT_NAV_ITEMS } from './storefront-nav';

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
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 border-b border-line bg-surface-card">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-6 lg:px-8">
          <Link
            href={homePath}
            className="flex min-h-[44px] min-w-0 items-center gap-2 rounded text-base font-bold tracking-tight text-ink hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus sm:text-lg"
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

          <StorefrontHeaderActions
            catalogue={catalogue}
            basketPath={basketPath}
            isBasket={isBasket}
            isMounted={isMounted}
            itemCount={itemCount}
            menuOpen={menuOpen}
            href={href}
            onSearch={() => router.push(href('/?focus=search'))}
            onOpenMenu={() => setMenuOpen(true)}
          />
        </div>
      </header>

      <StorefrontMobileMenu
        open={menuOpen}
        displayName={displayName}
        pathname={pathname}
        itemCount={itemCount}
        isMounted={isMounted}
        href={href}
        onClose={() => setMenuOpen(false)}
      />
    </>
  );
}
