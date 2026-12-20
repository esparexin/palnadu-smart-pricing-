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

  it('calls form template endpoints and parses responses via shared contracts', async () => {
    const templateId = '00000000-0000-4000-8000-000000000011';
    const categoryId = '00000000-0000-4000-8000-000000000022';
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ items: [], total: 0 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ appliedTemplates: [], fields: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          id: templateId,
          shopId: '00000000-0000-4000-8000-000000000001',
          scope: 'shop',
          visibility: 'private',
          sourceTemplateId: null,
          name: 'Custom CCTV',
          slug: 'custom-cctv',
          description: null,
          isActive: true,
          fields: [],
          assignedCategoryIds: [categoryId],
          createdAt: '2026-12-17T00:00:00.000Z',
          updatedAt: '2026-12-17T00:00:00.000Z',
        }),
      });
    vi.stubGlobal('fetch', fetchMock);
    try {
      const client = new ApiClient({ baseUrl: 'http://localhost:3001' });
      client.setActiveShopId('00000000-0000-4000-8000-000000000001');
      const list = await client.masterData.templates.list({ scope: 'global' });
      expect(list.items).toEqual([]);

      const resolved = await client.masterData.templates.resolveProductForm({
        categoryIds: [categoryId],
      });
      expect(resolved.fields).toEqual([]);

      const copy = await client.masterData.templates.duplicate(templateId, {
        name: 'Custom CCTV',
        slug: 'custom-cctv',
        categoryIds: [categoryId],
      });
      expect(copy.slug).toBe('custom-cctv');
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        `http://localhost:3001/api/v1/admin/master-data/product-form?categoryIds=${categoryId}`,
        expect.anything(),
      );
      expect(fetchMock).toHaveBeenNthCalledWith(
        3,
        `http://localhost:3001/api/v1/admin/master-data/templates/${templateId}/duplicate`,
        expect.objectContaining({ method: 'POST' }),
      );
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
