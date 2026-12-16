import React from 'react';
import { metadataFor, privateMetadata, publicOrigin } from './site';
import { redirect, notFound } from 'next/navigation';
import Product from '../screens/product';
import { readProduct } from './catalogue';
import { JsonLd, productGraph } from './schema';

type ProductProps = { params: Promise<{ slug: string }> };
export async function productMetadata({ params }: ProductProps) {
  const product = await readProduct((await params).slug);
  if (!product) return privateMetadata;
  return metadataFor(
    '/products/' + product.slug,
    product.name,
    product.description?.trim().slice(0, 160) ||
      'View specifications and request a quotation for ' + product.name + '.',
    product,
  );
}

export async function ProductPage({ params }: ProductProps) {
  const { slug } = await params;
  const product = await readProduct(slug);
  if (product === null) notFound();
  if (product && product.slug !== slug) redirect('/products/' + product.slug);
  const origin = publicOrigin();
  return (
    <>
      {origin && product && <JsonLd nodes={productGraph(origin, product)} />}
      <Product key={slug} initial={product} />
    </>
  );
}
