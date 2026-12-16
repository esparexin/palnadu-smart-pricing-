import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { buildShopStorefrontPath } from '@palnadu/contracts';
import { metadataFor, privateMetadata, publicOrigin } from './site';
import { ShopProvider } from '../context/shop-context';
import Categories from '../screens/categories';
import { readCategories, readShop } from './catalogue';
import { JsonLd, itemList } from './schema';

type CategoryProps = { params?: Promise<{ shopSlug?: string }> };

function categoryBase(shopSlug: string | undefined, isDefault: boolean): string {
  const base = buildShopStorefrontPath(shopSlug, isDefault);
  return base === '/' ? '/categories' : `${base}/categories`;
}

function queryBase(shopSlug: string | undefined, isDefault: boolean): string {
  const base = buildShopStorefrontPath(shopSlug, isDefault);
  return base === '/' ? '/?' : `${base}?`;
}

async function loadCategoryContext(props: CategoryProps) {
  const shopSlug = props.params ? (await props.params).shopSlug : undefined;
  const [categories, shop] = await Promise.all([readCategories(shopSlug), readShop(shopSlug)]);
  return { shopSlug, categories, shop };
}

export async function categoryMetadata(props: CategoryProps) {
  const { shopSlug, categories, shop } = await loadCategoryContext(props);
  if ((shopSlug && !shop) || !categories || categories.length <= 1) return privateMetadata;
  const isDefault = shop?.isDefault ?? !shopSlug;
  const name = shop?.tradingName ?? shop?.name ?? 'commercial equipment';
  return metadataFor(
    categoryBase(shop?.slug ?? shopSlug, isDefault),
    'Product Categories',
    `Browse ${name} by category and select products for a quotation.`,
    undefined,
    shop,
  );
}

export async function CategoryPage(props: CategoryProps) {
  const { shopSlug, categories, shop } = await loadCategoryContext(props);
  if (shopSlug && !shop) notFound();
  if (categories?.length === 1) {
    redirect(`${queryBase(shopSlug, !shopSlug)}category=${encodeURIComponent(categories[0].slug)}`);
  }
  const origin = publicOrigin();
  const prefix = queryBase(shop?.slug ?? shopSlug, shop?.isDefault ?? !shopSlug);
  const content = (
    <>
      {origin && categories && (
        <JsonLd
          nodes={[
            itemList(
              categories.map((c) => ({
                name: c.name,
                url: origin + prefix + 'category=' + encodeURIComponent(c.slug),
              })),
            ),
          ]}
        />
      )}
      <Categories initial={categories} />
    </>
  );
  return !shopSlug && shop ? <ShopProvider shop={shop}>{content}</ShopProvider> : content;
}
