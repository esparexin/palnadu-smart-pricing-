import React from 'react';
import { metadataFor, privateMetadata, publicOrigin } from './site';
import { redirect } from 'next/navigation';
import Categories from '../screens/categories';
import { readCategories } from './catalogue';
import { JsonLd, itemList } from './schema';

export async function categoryMetadata() {
  const cats = await readCategories();
  return cats && cats.length > 1
    ? metadataFor(
        '/categories',
        'Product Categories',
        'Browse commercial equipment by category and select products for a quotation.',
      )
    : privateMetadata;
}

export async function CategoryPage() {
  const categories = await readCategories();
  if (categories?.length === 1) redirect('/?category=' + encodeURIComponent(categories[0].slug));
  const origin = publicOrigin();
  return (
    <>
      {origin && categories && (
        <JsonLd
          nodes={[
            itemList(
              categories.map((c) => ({
                name: c.name,
                url: origin + '/?category=' + encodeURIComponent(c.slug),
              })),
            ),
          ]}
        />
      )}
      <Categories initial={categories} />
    </>
  );
}
