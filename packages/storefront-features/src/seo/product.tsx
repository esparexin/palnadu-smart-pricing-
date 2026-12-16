import React from 'react';
import { buildShopProductPath } from '@palnadu/contracts';
import { metadataFor, privateMetadata, publicOrigin } from './site';
import { redirect, notFound } from 'next/navigation';
import { ShopProvider } from '../context/shop-context';
import Product from '../screens/product';
import { readProduct, readShop } from './catalogue';
import { JsonLd, productGraph } from './schema';

type ProductProps = { params: Promise<{ slug: string; shopSlug?: string }> };

export async function productMetadata({ params }: ProductProps) {
  const { slug, shopSlug } = await params;
  const [product, shop] = await Promise.all([
    readProduct(slug, shopSlug),
    shopSlug ? readShop(shopSlug) : readShop(),
  ]);
  if (!product || (shopSlug && shop === null)) return privateMetadata;
  const isDefault = shop?.isDefault ?? !shopSlug;
  return metadataFor(
    buildShopProductPath(shop?.slug ?? shopSlug, product.slug, isDefault),
    product.name,
    product.description?.trim().slice(0, 160) ||
      'View specifications and request a quotation for ' + product.name + '.',
    product,
    shop,
  );
}

export async function ProductPage({ params }: ProductProps) {
  const { slug, shopSlug } = await params;
  const [product, shop] = await Promise.all([
    readProduct(slug, shopSlug),
    shopSlug ? readShop(shopSlug) : readShop(),
  ]);
  if ((shopSlug && shop === null) || product === null) notFound();
  if (product && product.slug !== slug) {
    redirect(buildShopProductPath(shopSlug, product.slug, !shopSlug));
  }
  const origin = publicOrigin();
  const content = (
    <>
      {origin && product && <JsonLd nodes={productGraph(origin, product, shop)} />}
      <Product key={`${shopSlug ?? 'default'}:${slug}`} initial={product} />
    </>
  );
  return !shopSlug && shop ? <ShopProvider shop={shop}>{content}</ShopProvider> : content;
}
