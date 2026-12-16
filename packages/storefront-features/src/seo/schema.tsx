import React from 'react';
import type { PublicProductDto } from '@palnadu/contracts';
import { siteName, productImage } from './site';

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

export function organization(origin: string) {
  const streetAddress = process.env.STOREFRONT_STREET?.trim();
  const addressLocality = process.env.STOREFRONT_CITY?.trim();
  const addressCountry = process.env.STOREFRONT_COUNTRY?.trim();
  const address =
    streetAddress && addressLocality && addressCountry
      ? {
          '@type': 'PostalAddress',
          streetAddress,
          addressLocality,
          addressCountry,
        }
      : undefined;
  return {
    '@type': address ? 'LocalBusiness' : 'Organization',
    '@id': origin + '/#business',
    name: siteName,
    url: origin + '/',
    address,
  };
}

export function productGraph(origin: string, product: PublicProductDto) {
  const url = origin + '/products/' + product.slug;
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
        { name: 'Catalogue', url: origin + '/' },
        { name: product.name, url },
      ],
      'BreadcrumbList',
    ),
  ];
}
