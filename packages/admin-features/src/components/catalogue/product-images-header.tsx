'use client';

import React from 'react';
import { PRODUCT_IMAGE_LIMITS, type ProductStatus } from '@palnadu/contracts';

export function ProductImagesHeader({
  imagesCount,
  productStatus,
  editingImage,
  addDisabled,
  atMax,
  onDiscover,
  onAdd,
}: {
  imagesCount: number;
  productStatus: ProductStatus;
  editingImage: boolean;
  addDisabled: boolean;
  atMax: boolean;
  onDiscover: () => void;
  onAdd: () => void;
}) {
  const limitTitle = atMax
    ? `Maximum ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images reached`
    : undefined;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
      <div>
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-slate-900">Product Media &amp; Images</h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {imagesCount} of {PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images
          </span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          {productStatus === 'draft'
            ? `Add at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} image${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED === 1 ? '' : 's'} to publish (or press Cmd/Ctrl+V here to paste).`
            : `Accepted: ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED}–${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images (press Cmd/Ctrl+V here to paste).`}
        </p>
      </div>
      {!editingImage && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={addDisabled}
            onClick={onDiscover}
            title={limitTitle}
            className="touch-target rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Discover Images
          </button>
          <button
            type="button"
            disabled={addDisabled}
            onClick={onAdd}
            title={limitTitle}
            className="touch-target rounded-lg border border-emerald-600 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
          >
            + Add Image
          </button>
        </div>
      )}
    </div>
  );
}
