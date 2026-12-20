'use client';

import React from 'react';
import { apiClient } from '@palnadu/api-client';

export function resolveImagePreviewUrl(
  uploadMode: 'file' | 'url',
  filePreviewUrl: string | null,
  rawUrl: string,
): string | null {
  if (uploadMode === 'file') return filePreviewUrl;
  const trimmed = rawUrl.trim();
  return /^https?:\/\/.+/i.test(trimmed) ? trimmed : null;
}

export function ImagePreviewBox({
  src,
  alt,
  failed,
  onError,
}: {
  src: string | null;
  alt: string;
  failed: boolean;
  onError: () => void;
}) {
  if (!src) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2">
      <p className="mb-1.5 text-[11px] font-medium text-slate-500">Preview</p>
      {failed ? (
        <p className="py-4 text-center text-xs text-amber-700">
          Preview could not load (the URL may block cross-origin embeds or be unreachable).
        </p>
      ) : (
        <div className="flex h-36 w-full items-center justify-center overflow-hidden rounded bg-slate-100">
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={onError}
            className="h-full w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}

export async function saveProductImageEntry(params: {
  productId: string;
  replaceImageId?: string;
  uploadMode: 'file' | 'url';
  file: File | null;
  url: string;
  altText: string;
  isPrimary: boolean;
  imagesCount: number;
}): Promise<void> {
  const { productId, replaceImageId, uploadMode, file, url, altText, isPrimary, imagesCount } =
    params;
  const trimmedAlt = altText.trim();
  const trimmedUrl = url.trim();
  if (replaceImageId) {
    if (uploadMode === 'file' && file) {
      await apiClient.media.replaceProductImage(productId, replaceImageId, file, {
        altText: trimmedAlt,
      });
    } else {
      await apiClient.catalogue.updateImage(productId, replaceImageId, {
        url: trimmedUrl,
        altText: trimmedAlt,
      });
    }
    return;
  }
  if (uploadMode === 'file' && file) {
    await apiClient.media.uploadProductImage(productId, file, { altText: trimmedAlt, isPrimary });
  } else {
    await apiClient.catalogue.createImage(productId, {
      url: trimmedUrl,
      altText: trimmedAlt,
      isPrimary,
      sortOrder: imagesCount,
      rightsStatus: 'manual_upload',
    });
  }
}
