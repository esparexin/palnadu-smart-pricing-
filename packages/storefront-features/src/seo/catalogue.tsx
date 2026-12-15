import { cache } from 'react';
import { StorefrontClient } from '@palnadu/api-client/storefront-client';
import {
  CategoryResponseSchema,
  PublicProductDtoSchema,
  PublicProductListResponseSchema,
  SlugSchema,
} from '@palnadu/contracts';
import type { MetadataRoute } from 'next';
import { publicOrigin } from './site';
import { pageSize } from '../screens/catalogue-query';

class MissingProduct extends Error {}

function publicClient() {
  const base =
    process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001';
  return new StorefrontClient({
    async request<T>(endpoint: string): Promise<T> {
      const response = await fetch(base.replace(/\/$/, '') + endpoint, {
        next: { revalidate: 30, tags: ['catalogue'] },
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(2000),
      });
      if (response.status === 404) throw new MissingProduct();
      if (!response.ok) throw new Error('Public catalogue unavailable');
      return response.json();
    },
  });
}

export const readProduct = cache(async (slug: string) => {
  const parsed = SlugSchema.safeParse(slug);
  if (!parsed.success) return null;
  try {
    const product = PublicProductDtoSchema.parse(
      await publicClient().getProductBySlug(parsed.data),
    );
    return product.slug === parsed.data ? product : null;
  } catch (error) {
    return error instanceof MissingProduct ? null : undefined;
  }
});

export const readCategories = cache(async () => {
  try {
    return CategoryResponseSchema.array().parse(await publicClient().listCategories());
  } catch {
    return undefined;
  }
});

export const readHome = cache(async () => {
  const client = publicClient();
  try {
    const [categories, result] = await Promise.all([
      readCategories(),
      client.listProducts({ limit: pageSize, offset: 0 }),
    ]);
    if (!categories) return;
    const categorySlug = categories.length === 1 ? categories[0]?.slug : undefined;
    const data = categorySlug
      ? await client.listProducts({ limit: pageSize, offset: 0, categorySlug })
      : result;
    return { categories, data: PublicProductListResponseSchema.parse(data) };
  } catch {
    return undefined;
  }
});

export async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicOrigin();
  if (!origin) return [];
  const client = publicClient();
  const urls = new Set([origin + '/']);
  const categories = await readCategories();
  if (!categories) throw new Error('Catalogue unavailable');
  if (categories.length > 1) urls.add(origin + '/categories');
  let offset = 0;
  while (true) {
    const { items, total } = PublicProductListResponseSchema.parse(
      await client.listProducts({ limit: 100, offset }),
    );
    for (const item of items) {
      const slug = SlugSchema.safeParse(item.slug);
      if (slug.success && slug.data === item.slug) urls.add(origin + '/products/' + slug.data);
    }
    offset += items.length;
    if (offset >= total) break;
    if (!items.length || total > 49998)
      throw new Error('Catalogue cannot fit a single complete sitemap');
  }
  return Array.from(urls, (url) => ({ url }));
}
