'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { SMARTQUOTE_BRAND, type PublicShopProfile } from '@palnadu/contracts';

export function resolveShopPath(shopSlug: string | undefined | null, subPath: string): string {
  const normalizedSlug = shopSlug?.trim().toLowerCase();
  if (!normalizedSlug) return subPath;
  const base = `/s/${normalizedSlug}`;
  if (subPath === '/' || subPath === '') return base;
  if (subPath.startsWith('/?')) return `${base}${subPath.slice(1)}`;
  return `${base}${subPath.startsWith('/') ? subPath : `/${subPath}`}`;
}

export interface ShopContextValue {
  shopSlug?: string;
  shop: PublicShopProfile | null;
  displayName: string;
  basePath: string;
  href: (subPath: string) => string;
}

const DEFAULT_SHOP_CONTEXT: ShopContextValue = {
  shopSlug: undefined,
  shop: null,
  displayName: SMARTQUOTE_BRAND.fullTitle,
  basePath: '',
  href: (subPath: string) => subPath,
};

const ShopContext = createContext<ShopContextValue>(DEFAULT_SHOP_CONTEXT);

export function ShopProvider({
  shopSlug,
  shop = null,
  children,
}: {
  shopSlug?: string;
  shop?: PublicShopProfile | null;
  children: React.ReactNode;
}) {
  const normalizedSlug = shopSlug?.trim().toLowerCase() || undefined;
  const value = useMemo<ShopContextValue>(
    () => ({
      shopSlug: normalizedSlug,
      shop,
      displayName: shop?.tradingName || shop?.name || SMARTQUOTE_BRAND.fullTitle,
      basePath: normalizedSlug ? `/s/${normalizedSlug}` : '',
      href: (subPath: string) => resolveShopPath(normalizedSlug, subPath),
    }),
    [normalizedSlug, shop],
  );
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopContextValue {
  return useContext(ShopContext);
}
