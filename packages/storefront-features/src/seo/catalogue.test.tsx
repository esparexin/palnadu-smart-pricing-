import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { readProduct, readHome, sitemap } from './catalogue';
import { JsonLd, organization, productGraph } from './schema';
import { metadataFor } from './site';

const origin = 'https://shop.example.test';
const product = {
  id: 'd072eaad-b3c6-45ac-8eb3-000000000001',
  slug: 'camera',
  name: 'Camera </script><script>',
  unit: 'pc',
  images: [{ url: '/camera.jpg', altText: 'Camera', isPrimary: true }],
  categories: [],
  variants: [],
  specifications: {},
  description: 'Specs',
  brand: null,
  model: null,
};
const request = vi.fn();
const respond = (data: unknown) => request.mockResolvedValueOnce(Response.json(data));
beforeEach(() => {
  request.mockReset();
  vi.stubGlobal('fetch', request);
  vi.stubEnv('PUBLIC_APP_URL', origin);
  vi.stubEnv('API_INTERNAL_URL', 'http://127.0.0.1:3001');
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('uses public product facts and escapes embedded script delimiters', () => {
  const html = renderToStaticMarkup(<JsonLd nodes={productGraph(origin, product)} />);
  expect(html).not.toMatch(/<\/script><script>|price|offer|sku/i);
  expect(JSON.parse(html.slice(html.indexOf('>') + 1, -9))['@graph'][0]).toMatchObject({
    name: product.name,
    image: origin + '/camera.jpg',
  });
  expect(metadataFor('/products/camera', product.name, 'Specs', product).openGraph?.images).toEqual(
    [origin + '/camera.jpg'],
  );
});

it('only identifies a local business with a complete public address', () => {
  vi.stubEnv('STOREFRONT_STREET', '');
  vi.stubEnv('STOREFRONT_CITY', 'Example');
  vi.stubEnv('STOREFRONT_COUNTRY', 'IN');
  expect(organization(origin)['@type']).toBe('Organization');
  vi.stubEnv('STOREFRONT_STREET', '1 Example Road');
  expect(organization(origin)['@type']).toBe('LocalBusiness');
});

it('rejects invalid paths, missing records and non-public fields before rendering', async () => {
  expect(await readProduct('../admin')).toBeNull();
  expect(request).not.toHaveBeenCalled();
  request.mockResolvedValueOnce(new Response(null, { status: 404 }));
  expect(await readProduct('missing')).toBeNull();
  respond({ ...product, pricePaise: 499 });
  expect(await readProduct('camera')).toBeUndefined();
  respond(product);
  expect(await readProduct('camera')).toEqual(product);
  expect(request).toHaveBeenLastCalledWith(
    'http://127.0.0.1:3001/api/v1/public/products/camera',
    expect.objectContaining({ credentials: 'omit', redirect: 'error' }),
  );
});

it('preserves automatic category filtering and omits redirecting pages from the sitemap', async () => {
  const category = {
    id: product.id,
    name: 'Cameras',
    slug: 'cameras',
    parentId: null,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
  };
  respond([category]);
  respond({ items: [product], total: 1 });
  respond({ items: [], total: 0 });
  expect((await readHome())?.data.total).toBe(0);
  expect(request.mock.calls[2][0]).toContain('categorySlug=cameras');
  respond([category]);
  respond({ items: [product], total: 2 });
  respond({ items: [{ ...product, slug: 'tripod' }], total: 2 });
  respond({ items: [] });
  expect(await sitemap()).toEqual(
    ['/', '/products/camera', '/products/tripod'].map((path) => ({ url: origin + path })),
  );
  expect(request.mock.calls.at(-2)?.[0]).toContain('offset=1');
  expect(request.mock.calls.at(-1)?.[0]).toContain('/api/v1/public/shops');
});
