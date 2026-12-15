import { describe, expect, it, vi } from 'vitest';
import { shareOrDownloadPdf } from './pdf-share.js';

function createPdfResponse(ok = true, status = 200) {
  return {
    ok,
    status,
    blob: async () => new Blob(['%PDF-1.4\n'], { type: 'application/pdf' }),
  } as unknown as Response;
}

describe('shareOrDownloadPdf', () => {
  it('shares the PDF File object without sharing private URLs when Web Share file sharing is supported', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const canShare = vi.fn().mockReturnValue(true);
    const downloadImpl = vi.fn();

    const result = await shareOrDownloadPdf(
      {
        url: '/api/v1/public/guest/quotations/123/pdf',
        filename: 'Quotation-ENQ-1.pdf',
        title: 'Quotation ENQ-1',
      },
      {
        fetchImpl: vi.fn().mockResolvedValue(createPdfResponse()) as unknown as typeof fetch,
        downloadImpl,
        navigatorRef: { share, canShare },
      },
    );

    expect(result).toEqual({ outcome: 'shared' });
    expect(canShare).toHaveBeenCalledTimes(1);
    expect(share).toHaveBeenCalledTimes(1);
    const payload = share.mock.calls[0]?.[0] as ShareData;
    expect(payload.url).toBeUndefined();
    expect(payload.title).toBe('Quotation ENQ-1');
    expect(payload.files?.[0]?.name).toBe('Quotation-ENQ-1.pdf');
    expect(payload.files?.[0]?.type).toBe('application/pdf');
    expect(downloadImpl).not.toHaveBeenCalled();
  });

  it('falls back to downloading the PDF file when native file sharing is unsupported', async () => {
    const downloadImpl = vi.fn();
    const result = await shareOrDownloadPdf(
      {
        url: '/api/v1/public/guest/quotations/123/pdf',
        filename: 'Quotation-ENQ-1.pdf',
        title: 'Quotation ENQ-1',
      },
      {
        fetchImpl: vi.fn().mockResolvedValue(createPdfResponse()) as unknown as typeof fetch,
        downloadImpl,
        navigatorRef: {
          share: vi.fn(),
          canShare: vi.fn().mockReturnValue(false),
        },
      },
    );

    expect(result).toEqual({ outcome: 'downloaded' });
    expect(downloadImpl).toHaveBeenCalledTimes(1);
  });

  it('returns cancelled without fallback download when the user aborts the native share sheet', async () => {
    const downloadImpl = vi.fn();
    const abortErr = new Error('Share canceled');
    abortErr.name = 'AbortError';

    const result = await shareOrDownloadPdf(
      {
        url: '/api/v1/public/guest/quotations/123/pdf',
        filename: 'Quotation-ENQ-1.pdf',
        title: 'Quotation ENQ-1',
      },
      {
        fetchImpl: vi.fn().mockResolvedValue(createPdfResponse()) as unknown as typeof fetch,
        downloadImpl,
        navigatorRef: {
          share: vi.fn().mockRejectedValue(abortErr),
          canShare: vi.fn().mockReturnValue(true),
        },
      },
    );

    expect(result).toEqual({ outcome: 'cancelled' });
    expect(downloadImpl).not.toHaveBeenCalled();
  });
});
