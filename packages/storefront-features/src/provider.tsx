'use client';

import React, { createContext, useContext } from 'react';
import type { StorefrontClient } from '@palnadu/api-client/storefront-client';
import { NotificationProvider } from '@palnadu/ui/notification-context';
import { BasketProvider } from './context/basket-context';

const ClientContext = createContext<StorefrontClient | null>(null);

export function useStorefront() {
  const client = useContext(ClientContext);
  if (!client) throw new Error('useStorefront requires a StorefrontProvider');
  return client;
}

export function StorefrontProvider({
  client,
  children,
}: {
  client: StorefrontClient;
  children: React.ReactNode;
}) {
  return (
    <ClientContext.Provider value={client}>
      <NotificationProvider>
        <BasketProvider>{children}</BasketProvider>
      </NotificationProvider>
    </ClientContext.Provider>
  );
}
