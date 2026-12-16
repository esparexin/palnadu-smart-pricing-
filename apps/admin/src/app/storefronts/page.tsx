import React from 'react';
import { PublicShopListResponseSchema } from '@palnadu/contracts';
import { StorefrontsDirectory } from '@palnadu/ui/smartquote-storefronts';

export const dynamic = 'force-dynamic';

export default async function AdminStorefrontsPage() {
  const base =
    process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001';
  const storefrontBaseUrl = process.env.NEXT_PUBLIC_STOREFRONT_URL || '';

  try {
    const response = await fetch(`${base.replace(/\/$/, '')}/api/v1/public/shops`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) {
      return <StorefrontsDirectory shops={[]} unavailable storefrontBaseUrl={storefrontBaseUrl} />;
    }
    const parsed = PublicShopListResponseSchema.parse(await response.json());
    return <StorefrontsDirectory shops={parsed.items} storefrontBaseUrl={storefrontBaseUrl} />;
  } catch {
    return <StorefrontsDirectory shops={[]} unavailable storefrontBaseUrl={storefrontBaseUrl} />;
  }
}
