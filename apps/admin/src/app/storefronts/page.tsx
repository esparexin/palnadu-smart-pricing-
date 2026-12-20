import React from 'react';
import { createPublicServerRequestExecutor } from '@palnadu/api-client/request';
import { StorefrontClient } from '@palnadu/api-client/storefront-client';
import { PublicShopListResponseSchema } from '@palnadu/contracts';
import { StorefrontsDirectory } from '@palnadu/ui/smartquote-storefronts';

export const dynamic = 'force-dynamic';

export default async function AdminStorefrontsPage() {
  const storefrontBaseUrl = process.env.NEXT_PUBLIC_STOREFRONT_URL || '';
  const client = new StorefrontClient(createPublicServerRequestExecutor({ cache: 'no-store' }));

  try {
    const parsed = PublicShopListResponseSchema.parse(await client.listPublicShops());
    return <StorefrontsDirectory shops={parsed.items} storefrontBaseUrl={storefrontBaseUrl} />;
  } catch {
    return <StorefrontsDirectory shops={[]} unavailable storefrontBaseUrl={storefrontBaseUrl} />;
  }
}
