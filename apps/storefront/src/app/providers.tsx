'use client';

import React from 'react';
import type { PublicShopProfile } from '@palnadu/contracts';
import { StorefrontProvider } from '@palnadu/storefront-features/provider';
import { apiClient } from '../lib/api-client';

export default function Providers({
  children,
  shopSlug,
  shop,
}: {
  children: React.ReactNode;
  shopSlug?: string;
  shop?: PublicShopProfile | null;
}) {
  return (
    <StorefrontProvider client={apiClient.storefront} shopSlug={shopSlug} shop={shop}>
      {children}
    </StorefrontProvider>
  );
}
