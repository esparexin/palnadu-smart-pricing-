import React from 'react';
import { notFound } from 'next/navigation';
import {
  buildShopProductPath,
  buildShopStorefrontPath,
  parseStorefrontCatalogueRouteState,
} from '@palnadu/contracts';
import { metadataFor, privateMetadata, publicOrigin, siteName } from './site';
import { ShopProvider } from '../context/shop-context';
import Home from '../screens/home';
import { readHome, readShop } from './catalogue';
import { JsonLd, organization, itemList } from './schema';

type HomeProps = {
  params?: Promise<{ shopSlug?: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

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
  const atRoot = !shopSlug;
  const canonicalPath = buildShopStorefrontPath(shop?.slug ?? shopSlug, atRoot);
  const shopTitle = shop?.tradingName ?? shop?.name ?? siteName;
  const heading =
    shop && (!atRoot || !shop.isDefault) ? shopTitle : 'Commercial Products & Quotations';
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
  const routeState = parseStorefrontCatalogueRouteState(await props.searchParams);
  const meta = buildHomeMeta(shopSlug, shop);
  const initial = await readHome(shopSlug);
  const hasProducts = Boolean(initial?.data.items.length);
  const shopTitle = shop?.tradingName ?? shop?.name ?? siteName;

  if (!routeState.isListing) {
    return !hasProducts ? { ...meta, robots: privateMetadata.robots } : meta;
  }

  // Contextual metadata for categories/brands while marking search/sort/viewAll permutations noindex
  const matchedCat = routeState.category
    ? initial?.categories.find((c) => c.slug === routeState.category)
    : undefined;
  const contextTitle = matchedCat
    ? `${matchedCat.name} | ${shopTitle}`
    : routeState.brand
      ? `${routeState.brand} Products | ${shopTitle}`
      : `All Products | ${shopTitle}`;

  return {
    ...meta,
    title: contextTitle,
    robots: privateMetadata.robots,
  };
}

export async function HomePage(props: HomeProps) {
  const { shopSlug, shop } = await loadHomeContext(props);
  if (shopSlug && shop === null) notFound();
  const routeState = parseStorefrontCatalogueRouteState(await props.searchParams);

  const wrap = (node: React.ReactNode) =>
    !shopSlug && shop ? <ShopProvider shop={shop}>{node}</ShopProvider> : node;

  if (routeState.isListing) {
    return wrap(<Home routeState={routeState} />);
  }
  const initial = await readHome(shopSlug);
  const origin = publicOrigin();
  if (!initial || !origin) return wrap(<Home initial={initial} routeState={routeState} />);

  const atRoot = !shopSlug;
  const slug = shop?.slug ?? shopSlug;
  const business = organization(origin, shop, atRoot);
  const products = initial.data.items.map((p) => ({
    name: p.name,
    url: origin + buildShopProductPath(slug, p.slug, atRoot),
  }));

  return wrap(
    <>
      <JsonLd
        nodes={[
          business,
          {
            '@type': 'WebSite',
            name: shop?.tradingName ?? shop?.name ?? siteName,
            url: origin + buildShopStorefrontPath(slug, atRoot),
            publisher: { '@id': business['@id'] },
          },
          itemList(products),
        ]}
      />
      <Home initial={initial} routeState={routeState} address={formatAddress(business)} />
    </>,
  );
}
