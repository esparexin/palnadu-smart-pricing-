import type { RequestExecutor } from './request.js';
import { describe, expect, it, vi } from 'vitest';
import { MediaClient } from './media-client.js';

describe('MediaClient', () => {
  const mockExecutor: RequestExecutor = {
    request: vi.fn(),
  };

  it('uploads media file to /api/v1/admin/media/upload', async () => {
    const client = new MediaClient(mockExecutor);
    const mockFile = new Blob(['sample-bytes'], { type: 'image/png' });
    vi.mocked(mockExecutor.request).mockResolvedValueOnce({
      url: 'https://cdn.palnadusmart.in/media/products/20261116/uuid.webp',
      key: 'products/20261116/uuid.webp',
      size: 1200,
      width: 800,
      height: 600,
      contentType: 'image/webp',
    });

    const res = await client.uploadMedia(mockFile);

    expect(mockExecutor.request).toHaveBeenCalledWith(
      '/api/v1/admin/media/upload',
      expect.objectContaining({
        method: 'POST',
        body: expect.any(FormData),
      }),
    );
    expect(res.url).toContain('https://cdn.palnadusmart.in');
  });

  it('uploads product image to /api/v1/admin/products/:id/images/upload with metadata', async () => {
    const client = new MediaClient(mockExecutor);
    const mockFile = new Blob(['sample-bytes'], { type: 'image/png' });
    const productId = 'prod-123';

    vi.mocked(mockExecutor.request).mockResolvedValueOnce({
      id: 'img-1',
      productId,
      url: 'https://cdn.palnadusmart.in/media/products/prod-123/uuid.webp',
      altText: 'Front angle',
      isPrimary: true,
      variantId: null,
      sortOrder: 0,
      rightsStatus: 'manual_upload',
      createdAt: '2026-11-16T00:00:00.000Z',
      updatedAt: '2026-11-16T00:00:00.000Z',
    });

    const res = await client.uploadProductImage(productId, mockFile, {
      altText: 'Front angle',
      isPrimary: true,
      variantId: null,
    });

    expect(mockExecutor.request).toHaveBeenCalledWith(
      `/api/v1/admin/products/${productId}/images/upload`,
      expect.objectContaining({
        method: 'POST',
        body: expect.any(FormData),
      }),
    );
    expect(res.id).toBe('img-1');
    expect(res.isPrimary).toBe(true);
  });

  it('triggers candidate image discovery for a product', async () => {
    const client = new MediaClient(mockExecutor);
    const productId = 'prod-123';
    vi.mocked(mockExecutor.request).mockResolvedValueOnce([
      {
        id: 'cand-1',
        productId,
        sourceUrl: 'https://images.example.com/cam.jpg',
        matchConfidence: 'exact_model',
        status: 'pending',
      },
    ]);

    const res = await client.discoverImages(productId);
    expect(mockExecutor.request).toHaveBeenCalledWith(
      `/api/v1/admin/products/${productId}/images/discover`,
      { method: 'POST' },
    );
    expect(res).toHaveLength(1);
    expect(res[0]?.matchConfidence).toBe('exact_model');
  });

  it('approves and rejects image candidates', async () => {
    const client = new MediaClient(mockExecutor);
    const productId = 'prod-123';
    const candidateId = 'cand-1';

    vi.mocked(mockExecutor.request).mockResolvedValueOnce({
      candidate: { id: candidateId, status: 'approved' },
      image: { id: 'img-1', isPrimary: true },
    });

    const approveRes = await client.approveCandidate(productId, candidateId, { isPrimary: true });
    expect(approveRes.candidate.status).toBe('approved');

    vi.mocked(mockExecutor.request).mockResolvedValueOnce({ success: true });
    const rejectRes = await client.rejectCandidate(productId, candidateId);
    expect(rejectRes.success).toBe(true);
  });

  it('supports sequential multi-image uploads for newly created product and retries failures', async () => {
    const client = new MediaClient(mockExecutor);
    const productId = 'prod-multi-456';
    const files = [
      new Blob(['bytes-1'], { type: 'image/jpeg' }),
      new Blob(['bytes-2'], { type: 'image/jpeg' }),
    ];

    vi.mocked(mockExecutor.request)
      .mockResolvedValueOnce({ id: 'img-1', url: 'https://cdn.example.com/1.webp' })
      .mockRejectedValueOnce(new Error('Network timeout'))
      .mockResolvedValueOnce({ id: 'img-2', url: 'https://cdn.example.com/2.webp' });

    // First attempt: image 1 succeeds, image 2 fails
    const res1 = await client.uploadProductImage(productId, files[0]!, { isPrimary: true });
    expect(res1.id).toBe('img-1');

    await expect(
      client.uploadProductImage(productId, files[1]!, { isPrimary: false }),
    ).rejects.toThrow('Network timeout');

    // Retry attempt: only image 2 is retried
    const res2 = await client.uploadProductImage(productId, files[1]!, { isPrimary: false });
    expect(res2.id).toBe('img-2');
    expect(mockExecutor.request).toHaveBeenCalledTimes(3);
  });
});
