'use client';

import React, { createContext, useContext, useMemo } from 'react';
import type { PublicShopProfile } from '@palnadu/contracts';
import type { StorefrontClient } from '@palnadu/api-client/storefront-client';
import { ConnectivityBanner } from '@palnadu/ui/connectivity-banner';
import { NotificationBanner } from '@palnadu/ui/notification-banner';
import { NotificationProvider } from '@palnadu/ui/notification-context';
import { NavigationProvider } from './context/navigation';
import { BasketProvider } from './context/basket-context';
import { StorefrontSearchProvider } from './context/search-context';
import { ShopProvider } from './context/shop-context';

const ClientContext = createContext<StorefrontClient | null>(null);

export function useStorefront() {
  const client = useContext(ClientContext);
  if (!client) throw new Error('useStorefront requires a StorefrontProvider');
  return client;
}

export function StorefrontProvider({
  client,
  shopSlug,
  shop = null,
  children,
}: {
  client: StorefrontClient;
  shopSlug?: string;
  shop?: PublicShopProfile | null;
  children: React.ReactNode;
}) {
  const scopedClient = useMemo(
    () => (shopSlug ? client.forShop(shopSlug) : client),
    [client, shopSlug],
  );
  const tenantKey = shopSlug?.trim().toLowerCase() || 'default';

  return (
    <ShopProvider shopSlug={shopSlug} shop={shop}>
      <ClientContext.Provider value={scopedClient}>
        <NotificationProvider>
          <ConnectivityBanner />
          <NotificationBanner variant="floating" />
          <NavigationProvider key={tenantKey}>
            <StorefrontSearchProvider>
              <BasketProvider shopSlug={shopSlug}>{children}</BasketProvider>
            </StorefrontSearchProvider>
          </NavigationProvider>
        </NotificationProvider>
      </ClientContext.Provider>
    </ShopProvider>
  );
}
