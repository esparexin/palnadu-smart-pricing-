import React from 'react';
import { notFound } from 'next/navigation';
import { buildShopProductPath, buildShopStorefrontPath } from '@palnadu/contracts';
import { metadataFor, privateMetadata, publicOrigin, siteName } from './site';
import { ShopProvider } from '../context/shop-context';
import Home from '../screens/home';
import { readHome, readShop } from './catalogue';
import { JsonLd, organization, itemList } from './schema';

type HomeProps = {
  params?: Promise<{ shopSlug?: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function filtered(props: HomeProps) {
  const params = await props.searchParams;
  return Boolean(params.q || params.category || params.categorySlug);
}

async function loadHomeContext(props: HomeProps) {
  const shopSlug = props.params ? (await props.params).shopSlug : undefined;
  const shop = await readShop(shopSlug);
  return { shopSlug, shop };
}

function formatAddress(business: ReturnType<typeof organization>): string | undefined {
  const address = business.address as
    { streetAddress: string; addressLocality?: string; addressCountry?: string } | undefined;
  if (!address) return undefined;
  return [address.streetAddress, address.addressLocality, address.addressCountry]
    .filter(Boolean)
    .join(', ');
}

function buildHomeMeta(shopSlug: string | undefined, shop: Awaited<ReturnType<typeof readShop>>) {
  const isDefault = shop?.isDefault ?? !shopSlug;
  const canonicalPath = buildShopStorefrontPath(shop?.slug ?? shopSlug, isDefault);
  const shopTitle = shop?.tradingName ?? shop?.name ?? siteName;
  const heading = shop && !isDefault ? shopTitle : 'Commercial Products & Quotations';
  return metadataFor(
    canonicalPath,
    heading,
    `Browse ${shopTitle} products, compare specifications and add items to your basket to request a custom quotation.`,
    undefined,
    shop,
  );
}

export async function homeMetadata(props: HomeProps) {
  const { shopSlug, shop } = await loadHomeContext(props);
  if (shopSlug && shop === null) return privateMetadata;
  const meta = buildHomeMeta(shopSlug, shop);
  const initial = await readHome(shopSlug);
  const hasProducts = Boolean(initial?.data.items.length);
  return (await filtered(props)) || !hasProducts
    ? { ...meta, robots: privateMetadata.robots }
    : meta;
}

export async function HomePage(props: HomeProps) {
  const { shopSlug, shop } = await loadHomeContext(props);
  if (shopSlug && shop === null) notFound();

  const wrap = (node: React.ReactNode) =>
    !shopSlug && shop ? <ShopProvider shop={shop}>{node}</ShopProvider> : node;

  if (await filtered(props)) {
    const { q, category, categorySlug } = await props.searchParams;
    return wrap(<Home key={JSON.stringify([shopSlug, q, category, categorySlug])} />);
  }
  const initial = await readHome(shopSlug);
  const origin = publicOrigin();
  if (!initial || !origin) return wrap(<Home initial={initial} />);

  const isDefault = shop?.isDefault ?? !shopSlug;
  const slug = shop?.slug ?? shopSlug;
  const business = organization(origin, shop);
  const products = initial.data.items.map((p) => ({
    name: p.name,
    url: origin + buildShopProductPath(slug, p.slug, isDefault),
  }));

  return wrap(
    <>
      <JsonLd
        nodes={[
          business,
          {
            '@type': 'WebSite',
            name: shop?.tradingName ?? shop?.name ?? siteName,
            url: origin + buildShopStorefrontPath(slug, isDefault),
            publisher: { '@id': business['@id'] },
          },
          itemList(products),
        ]}
      />
      <Home initial={initial} address={formatAddress(business)} />
    </>,
  );
}
