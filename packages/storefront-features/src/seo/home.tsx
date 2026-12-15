import React from 'react';
import { metadataFor, privateMetadata, publicOrigin } from './site';
import Home from '../screens/home';
import { readHome } from './catalogue';
import { JsonLd, organization, itemList } from './schema';
import { siteName } from './site';

type HomeProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };
async function filtered(props: HomeProps) {
  const params = await props.searchParams;
  return Boolean(params.q || params.category || params.categorySlug);
}

export async function homeMetadata(props: HomeProps) {
  const meta = metadataFor(
    '/',
    'Commercial Products & Quotations',
    'Browse commercial equipment, compare specifications and add products to your basket to request a custom quotation.',
  );
  return (await filtered(props)) || !(await readHome()) ? { ...meta, ...privateMetadata } : meta;
}

export async function HomePage(props: HomeProps) {
  if (await filtered(props)) {
    const { q, category, categorySlug } = await props.searchParams;
    return <Home key={JSON.stringify([q, category, categorySlug])} />;
  }
  const initial = await readHome();
  const origin = publicOrigin();
  if (!initial || !origin) return <Home initial={initial} />;
  const business = organization(origin);
  const address = business.address;
  const products = initial.data.items.map((p) => ({
    name: p.name,
    url: origin + '/products/' + p.slug,
  }));
  return (
    <>
      <JsonLd
        nodes={[
          business,
          {
            '@type': 'WebSite',
            name: siteName,
            url: origin + '/',
            publisher: { '@id': business['@id'] },
          },
          itemList(products),
        ]}
      />
      <Home
        initial={initial}
        address={
          address &&
          [address.streetAddress, address.addressLocality, address.addressCountry].join(', ')
        }
      />
    </>
  );
}
