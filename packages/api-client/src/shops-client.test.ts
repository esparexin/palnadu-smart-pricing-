import { describe, expect, it, vi } from 'vitest';
import { ShopsClient } from './shops-client.js';

describe('ShopsClient', () => {
  it('sends requests to the admin shops endpoints with expected methods', async () => {
    const request = vi.fn().mockResolvedValue({ items: [] });
    const client = new ShopsClient({ request });

    await client.list();
    expect(request).toHaveBeenCalledWith('/api/v1/admin/shops');

    await client.get('shop-1');
    expect(request).toHaveBeenCalledWith('/api/v1/admin/shops/shop-1');

    await client.create({
      name: 'New Shop',
      slug: 'new-shop',
      acceptTerms: true,
      termsVersion: '2026-12-16',
      privacyVersion: '2026-12-16',
    });
    expect(request).toHaveBeenCalledWith('/api/v1/admin/shops', {
      method: 'POST',
      body: expect.stringContaining('"slug":"new-shop"'),
    });

    await client.update('shop-1', { name: 'Updated Shop' });
    expect(request).toHaveBeenCalledWith('/api/v1/admin/shops/shop-1', {
      method: 'PATCH',
      body: JSON.stringify({ name: 'Updated Shop' }),
    });
  });
});
