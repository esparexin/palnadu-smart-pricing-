import { describe, expect, it, vi } from 'vitest';
import { SHOP_ID_HEADER } from '@palnadu/contracts';
import { ApiClient } from '@palnadu/api-client';
import { StorefrontClient } from '@palnadu/api-client/storefront-client';

describe('API Client & Storefront Cache Tenant Isolation', () => {
  it('injects x-shop-id on admin routes only and clears cleanly on tenant change', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    try {
      const client = new ApiClient({ baseUrl: 'http://localhost:3001' });
      client.setActiveShopId('00000000-0000-4000-8000-000000000002');
      expect(client.getActiveShopId()).toBe('00000000-0000-4000-8000-000000000002');

      await client.request('/api/v1/admin/products');
      const adminHeaders = fetchMock.mock.calls[0]?.[1]?.headers as Headers;
      expect(adminHeaders.get(SHOP_ID_HEADER)).toBe('00000000-0000-4000-8000-000000000002');

      await client.request('/api/v1/public/products');
      const publicHeaders = fetchMock.mock.calls[1]?.[1]?.headers as Headers;
      expect(publicHeaders.get(SHOP_ID_HEADER)).toBeNull();

      client.setActiveShopId(null);
      await client.request('/api/v1/admin/products');
      const clearedHeaders = fetchMock.mock.calls[2]?.[1]?.headers as Headers;
      expect(clearedHeaders.get(SHOP_ID_HEADER)).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('scopes StorefrontClient caches and URLs by shopSlug', async () => {
    const requestMock = vi
      .fn()
      .mockResolvedValueOnce({ id: 'p-a', slug: 'dome-cam', name: 'Shop A Cam' })
      .mockResolvedValueOnce({ id: 'p-b', slug: 'dome-cam', name: 'Shop B Cam' })
      .mockResolvedValueOnce([{ id: 'c-a', name: 'Cat A', slug: 'cat-a', parentId: null }])
      .mockResolvedValueOnce([{ id: 'c-b', name: 'Cat B', slug: 'cat-b', parentId: null }]);

    const storefront = new StorefrontClient({ request: requestMock });
    const camA = await storefront.getProductBySlug('dome-cam', 'shop-a');
    const camB = await storefront.getProductBySlug('dome-cam', 'shop-b');
    const cachedCamA = await storefront.getProductBySlug('dome-cam', 'shop-a');

    expect(camA.name).toBe('Shop A Cam');
    expect(camB.name).toBe('Shop B Cam');
    expect(cachedCamA.name).toBe('Shop A Cam');

    const catsA = await storefront.listCategories(undefined, 'shop-a');
    const catsB = await storefront.listCategories(undefined, 'shop-b');
    expect(catsA[0]?.name).toBe('Cat A');
    expect(catsB[0]?.name).toBe('Cat B');
    expect(requestMock).toHaveBeenCalledTimes(4);
    expect(requestMock).toHaveBeenNthCalledWith(
      1,
      '/api/v1/public/products/dome-cam?shopSlug=shop-a',
    );
    expect(requestMock).toHaveBeenNthCalledWith(
      2,
      '/api/v1/public/products/dome-cam?shopSlug=shop-b',
    );
    expect(storefront.getGuestQuotationPdfUrl('q-1', 'shop-b')).toContain('shopSlug=shop-b');
  });
});
