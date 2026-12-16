import { describe, expect, it, vi } from 'vitest';
import { ApiClient } from './api-client.js';

describe('MasterDataClient', () => {
  it('calls shop-scoped and super-admin master data endpoints cleanly', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ items: [], total: 0 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    try {
      const client = new ApiClient({ baseUrl: 'http://localhost:3001' });
      client.setActiveShopId('00000000-0000-4000-8000-000000000001');
      await client.masterData.listUnits({ scope: 'global' });
      await client.masterData.listModels({ q: 't14' });
      await client.masterData.listPendingShares();

      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        'http://localhost:3001/api/v1/admin/master-data/units?scope=global',
        expect.anything(),
      );
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        'http://localhost:3001/api/v1/admin/master-data/models?q=t14',
        expect.anything(),
      );
      expect(fetchMock).toHaveBeenNthCalledWith(
        3,
        'http://localhost:3001/api/v1/admin/super-master-data/pending',
        expect.anything(),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
