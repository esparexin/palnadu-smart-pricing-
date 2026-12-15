export type PdfShareOutcome = 'shared' | 'downloaded' | 'cancelled';

export interface ShareOrDownloadPdfOptions {
  url: string;
  filename: string;
  title: string;
}

export async function fetchPdfBlob(url: string, fetchImpl: typeof fetch = fetch): Promise<Blob> {
  const response = await fetchImpl(url, {
    credentials: 'include',
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Could not fetch PDF (${response.status})`);
  }
  return response.blob();
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
}

function canSharePdfFile(
  nav: Pick<Navigator, 'share' | 'canShare'> | undefined,
  file: File,
): nav is Pick<Navigator, 'share' | 'canShare'> {
  return (
    Boolean(nav) &&
    typeof nav?.share === 'function' &&
    typeof nav?.canShare === 'function' &&
    nav.canShare({ files: [file] })
  );
}

/**
 * Shares an official quotation PDF via native Web Share API (`files` only, never sharing
 * private URLs or guest session tokens), falling back to a direct PDF download where unsupported.
 */
export async function shareOrDownloadPdf(
  options: ShareOrDownloadPdfOptions,
  deps?: {
    fetchImpl?: typeof fetch;
    downloadImpl?: (blob: Blob, filename: string) => void;
    navigatorRef?: Pick<Navigator, 'share' | 'canShare'>;
  },
): Promise<{ outcome: PdfShareOutcome }> {
  const fetchImpl = deps?.fetchImpl ?? fetch;
  const downloadImpl = deps?.downloadImpl ?? triggerBlobDownload;
  const nav = deps?.navigatorRef ?? (typeof navigator !== 'undefined' ? navigator : undefined);

  const rawBlob = await fetchPdfBlob(options.url, fetchImpl);
  const pdfFile = new File([rawBlob], options.filename, { type: 'application/pdf' });

  if (canSharePdfFile(nav, pdfFile)) {
    try {
      await nav.share({
        files: [pdfFile],
        title: options.title,
      });
      return { outcome: 'shared' };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { outcome: 'cancelled' };
      }
    }
  }

  downloadImpl(pdfFile, options.filename);
  return { outcome: 'downloaded' };
}
