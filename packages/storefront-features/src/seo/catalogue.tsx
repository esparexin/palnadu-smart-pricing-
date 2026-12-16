import { cache } from 'react';
import { StorefrontClient } from '@palnadu/api-client/storefront-client';
import {
  buildShopProductPath,
  buildShopStorefrontPath,
  CategoryResponseSchema,
  PublicProductDtoSchema,
  PublicProductListResponseSchema,
  PublicShopListResponseSchema,
  PublicShopProfileSchema,
  SlugSchema,
} from '@palnadu/contracts';
import type { MetadataRoute } from 'next';
import { isStorefrontIndexable, publicOrigin } from './site';
import { pageSize } from '../screens/catalogue-query';

class MissingResource extends Error {}

function publicClient(shopSlug?: string, customTag?: string) {
  const base =
    process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001';
  const tag = customTag || (shopSlug ? `catalogue:${shopSlug}` : 'catalogue');
  return new StorefrontClient(
    {
      async request<T>(endpoint: string): Promise<T> {
        const response = await fetch(base.replace(/\/$/, '') + endpoint, {
          next: { revalidate: 30, tags: [tag, 'catalogue'] },
          credentials: 'omit',
          redirect: 'error',
          signal: AbortSignal.timeout(2000),
        });
        if (response.status === 404) throw new MissingResource();
        if (!response.ok) throw new Error('Public catalogue unavailable');
        return response.json();
      },
    },
    shopSlug,
  );
}

export const readShop = cache(async (shopSlug?: string) => {
  if (shopSlug !== undefined) {
    const parsed = SlugSchema.safeParse(shopSlug);
    if (!parsed.success) return null;
  }
  try {
    return PublicShopProfileSchema.parse(await publicClient(shopSlug).getShop(shopSlug));
  } catch (error) {
    return error instanceof MissingResource ? null : undefined;
  }
});

export const readProduct = cache(async (slug: string, shopSlug?: string) => {
  const parsed = SlugSchema.safeParse(slug);
  if (!parsed.success) return null;
  try {
    const product = PublicProductDtoSchema.parse(
      await publicClient(shopSlug).getProductBySlug(parsed.data, shopSlug),
    );
    return product.slug === parsed.data ? product : null;
  } catch (error) {
    return error instanceof MissingResource ? null : undefined;
  }
});

export const readCategories = cache(async (shopSlug?: string) => {
  try {
    return CategoryResponseSchema.array().parse(
      await publicClient(shopSlug).listCategories(undefined, shopSlug),
    );
  } catch {
    return undefined;
  }
});

export const readHome = cache(async (shopSlug?: string) => {
  const client = publicClient(shopSlug);
  try {
    const [categories, result] = await Promise.all([
      readCategories(shopSlug),
      client.listProducts({ limit: pageSize, offset: 0, shopSlug }),
    ]);
    if (!categories) return;
    const categorySlug = categories.length === 1 ? categories[0]?.slug : undefined;
    const data = categorySlug
      ? await client.listProducts({ limit: pageSize, offset: 0, categorySlug, shopSlug })
      : result;
    return { categories, data: PublicProductListResponseSchema.parse(data) };
  } catch {
    return undefined;
  }
});

export async function appendShopSitemapUrls(
  urls: Set<string>,
  origin: string,
  shopSlug?: string,
  atRoot = !shopSlug,
): Promise<void> {
  const client = publicClient(shopSlug);
  const categories = await readCategories(shopSlug);
  if (!categories) throw new Error('Catalogue unavailable');
  const base = buildShopStorefrontPath(shopSlug, atRoot);
  urls.add(origin + base);
  if (categories.length > 1)
    urls.add(origin + (base === '/' ? '/categories' : `${base}/categories`));
  let offset = 0;
  while (true) {
    const { items, total } = PublicProductListResponseSchema.parse(
      await client.listProducts({ limit: 100, offset, shopSlug }),
    );
    for (const item of items) {
      const slug = SlugSchema.safeParse(item.slug);
      if (slug.success && slug.data === item.slug) {
        urls.add(origin + buildShopProductPath(shopSlug, slug.data, atRoot));
      }
    }
    offset += items.length;
    if (offset >= total) break;
    if (!items.length || total > 49998)
      throw new Error('Catalogue cannot fit a single complete sitemap');
  }
}

export async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicOrigin();
  if (!origin || !isStorefrontIndexable()) return [];
  const urls = new Set<string>();
  await appendShopSitemapUrls(urls, origin);

  try {
    const list = PublicShopListResponseSchema.safeParse(await publicClient().listPublicShops());
    if (list.success) {
      for (const shop of list.data.items) {
        if (!shop.isDefault && SlugSchema.safeParse(shop.slug).success) {
          await appendShopSitemapUrls(urls, origin, shop.slug);
        }
      }
    }
  } catch {
    // Preserve default-shop sitemap if multi-shop directory fetch fails or is mocked
  }

  return Array.from(urls, (url) => ({ url }));
}
