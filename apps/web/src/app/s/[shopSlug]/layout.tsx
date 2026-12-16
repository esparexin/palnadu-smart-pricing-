import React from 'react';
import { notFound } from 'next/navigation';
import { readShop } from '@palnadu/storefront-features/seo/catalogue';
import Providers from '../../providers';

export const dynamic = 'force-dynamic';

export default async function ShopLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ shopSlug: string }>;
}) {
  const { shopSlug } = await params;
  const shop = await readShop(shopSlug);
  if (shop === null) notFound();
  return (
    <Providers shopSlug={shop?.slug ?? shopSlug} shop={shop ?? null}>
      {children}
    </Providers>
  );
}
