import { afterEach, expect, it, vi } from 'vitest';
import { ApiClient } from './api-client';

afterEach(() => vi.unstubAllGlobals());

it('keeps cached public products separate from admin prices and other API origins', async () => {
  const publicList = { items: [{ name: 'Camera' }], total: 1 };
  const adminList = { items: [{ name: 'Camera', mrpPaise: 5000 }], total: 1 };
  const otherList = { items: [], total: 0 };
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(Response.json(publicList))
    .mockResolvedValueOnce(Response.json(adminList))
    .mockResolvedValueOnce(Response.json(otherList));
  vi.stubGlobal('fetch', fetchMock);
  const client = new ApiClient({ baseUrl: 'https://first.example' });
  const other = new ApiClient({ baseUrl: 'https://other.example' });
  const query = { q: 'Cam & Lens', offset: 0 };

  expect(await client.storefront.listProducts(query)).toEqual(publicList);
  expect(await client.catalogue.listProducts(query)).toEqual(adminList);
  expect(await client.storefront.listProducts(query)).toEqual(publicList);
  expect(await other.storefront.listProducts(query)).toEqual(otherList);
  expect(fetchMock.mock.calls[0]?.[1].credentials).toBe('include');
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    'https://first.example/api/v1/public/products?q=Cam+%26+Lens&offset=0',
    'https://first.example/api/v1/admin/products?q=Cam+%26+Lens&offset=0',
    'https://other.example/api/v1/public/products?q=Cam+%26+Lens&offset=0',
  ]);
});
