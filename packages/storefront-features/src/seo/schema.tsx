import React from 'react';
import {
  buildShopProductPath,
  buildShopStorefrontPath,
  type PublicProductDto,
  type PublicShopProfile,
} from '@palnadu/contracts';
import { productImage, safeHttpsUrl, siteName } from './site';

export function JsonLd({ nodes }: { nodes: object[] }) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(
    /</g,
    '\\u003c',
  );
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}

export function itemList(items: { name: string; url: string }[], type = 'ItemList') {
  return {
    '@type': type,
    itemListElement: items.map(({ name, url }, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name,
      item: url,
    })),
  };
}

function organizationAddress(shop?: PublicShopProfile | null) {
  const shopAddress = shop?.registeredAddress?.trim();
  if (shopAddress) return { '@type': 'PostalAddress', streetAddress: shopAddress };
  const streetAddress = process.env.STOREFRONT_STREET?.trim();
  const addressLocality = process.env.STOREFRONT_CITY?.trim();
  const addressCountry = process.env.STOREFRONT_COUNTRY?.trim();
  if (streetAddress && addressLocality && addressCountry) {
    return { '@type': 'PostalAddress', streetAddress, addressLocality, addressCountry };
  }
  return undefined;
}

function resolveShopFields(shop: PublicShopProfile | null | undefined, origin: string) {
  if (!shop) {
    return {
      name: siteName,
      logo: undefined,
      email: undefined,
      telephone: undefined,
      sameAs: undefined,
    };
  }
  return {
    name: shop.tradingName ?? shop.name,
    logo: safeHttpsUrl(shop.logoUrl, origin),
    email: shop.contactEmail ?? undefined,
    telephone: shop.contactPhone ?? undefined,
    sameAs: safeHttpsUrl(shop.websiteUrl, origin),
  };
}

export function organization(
  origin: string,
  shop?: PublicShopProfile | null,
  atRoot = shop?.isDefault ?? true,
) {
  const shopUrl = origin + buildShopStorefrontPath(shop?.slug, atRoot);
  const address = organizationAddress(shop);
  const fields = resolveShopFields(shop, origin);

  return {
    '@type': address ? 'LocalBusiness' : 'Organization',
    '@id': `${shopUrl}#business`,
    url: shopUrl,
    address,
    ...fields,
  };
}

export function productGraph(
  origin: string,
  product: PublicProductDto,
  shop?: PublicShopProfile | null,
  atRoot = shop?.isDefault ?? true,
) {
  const catalogueUrl = origin + buildShopStorefrontPath(shop?.slug, atRoot);
  const url = origin + buildShopProductPath(shop?.slug, product.slug, atRoot);
  return [
    {
      '@type': 'Product',
      name: product.name,
      url,
      description: product.description || undefined,
      model: product.model || undefined,
      image: productImage(product, origin),
      brand: product.brand ? { '@type': 'Brand', name: product.brand.name } : undefined,
      category: product.categories.map((c) => c.name),
    },
    itemList(
      [
        { name: shop?.tradingName || shop?.name || 'Catalogue', url: catalogueUrl },
        { name: product.name, url },
      ],
      'BreadcrumbList',
    ),
  ];
}
