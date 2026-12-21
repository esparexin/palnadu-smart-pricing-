'use client';

import React, { useState } from 'react';
import { PRODUCT_IMAGE_LIMITS, type ImageResponse, type ProductStatus } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { ImageDiscoveryModal } from '@palnadu/ui/image-discovery-modal';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { AddImageForm } from './add-image-form';
import { ProductImageCard } from './product-image-card';
import { ImageCountNotice, useProductImagesActions } from './product-images-helpers';

export interface ProductImagesSectionProps {
  productId: string;
  images: ImageResponse[];
  onRefresh: () => void;
  productStatus?: ProductStatus;
}

export function ProductImagesSection({
  productId,
  images,
  onRefresh,
  productStatus = 'draft',
}: ProductImagesSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [discoveryOpen, setDiscoveryOpen] = useState(false);
  const [replacingImageId, setReplacingImageId] = useState<string | null>(null);
  const [replacingAltText, setReplacingAltText] = useState('');
  const actions = useProductImagesActions(productId, images, productStatus, onRefresh);

  const editingImage = isAdding || Boolean(replacingImageId);
  const limitTitle = actions.atMax
    ? `Maximum ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images reached`
    : undefined;

  return (
    <div
      onPaste={(e) => void actions.handlePaste(e)}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-semibold text-base text-slate-900">Product Media &amp; Images</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {images.length} of {PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {productStatus === 'draft'
              ? `Add at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} image${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED === 1 ? '' : 's'} to publish (or press Cmd/Ctrl+V here to paste).`
              : `Accepted: ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED}–${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images (press Cmd/Ctrl+V here to paste).`}
          </p>
        </div>
        {!editingImage && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={actions.addDisabled}
              onClick={() => setDiscoveryOpen(true)}
              title={limitTitle}
              className="touch-target rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Discover Images
            </button>
            <button
              type="button"
              disabled={actions.addDisabled}
              onClick={() => setIsAdding(true)}
              title={limitTitle}
              className="touch-target rounded-lg border border-emerald-600 bg-white px-3 py-1.5 font-semibold text-xs text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
            >
              + Add Image
            </button>
          </div>
        )}
      </div>

      {actions.actionError && (
        <InlineAlert
          tone="error"
          message={actions.actionError}
          onDismiss={() => actions.setActionError(null)}
        />
      )}

      <ImageCountNotice status={productStatus} count={images.length} />

      {isAdding && (
        <AddImageForm
          productId={productId}
          imagesCount={images.length}
          onSuccess={() => {
            setIsAdding(false);
            onRefresh();
          }}
          onCancel={() => setIsAdding(false)}
        />
      )}

      {replacingImageId && (
        <AddImageForm
          productId={productId}
          imagesCount={images.length}
          replaceImageId={replacingImageId}
          initialAltText={replacingAltText}
          onSuccess={() => {
            setReplacingImageId(null);
            onRefresh();
          }}
          onCancel={() => setReplacingImageId(null)}
        />
      )}

      {images.length === 0 && !editingImage ? (
        <p className="text-xs text-ink-muted italic">No images attached to this product.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {images.map((img, idx) => (
            <ProductImageCard
              key={img.id}
              img={img}
              idx={idx}
              total={images.length}
              isBusy={actions.isBusy}
              isDeleteBlocked={actions.isDeleteBlocked}
              onSetPrimary={actions.handleSetPrimary}
              onMove={actions.handleMove}
              onReplace={(id, alt) => {
                setReplacingImageId(id);
                setReplacingAltText(alt);
              }}
              onDelete={actions.requestDelete}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(actions.pendingDeleteImageId)}
        title="Remove Image"
        message="Are you sure you want to remove this image?"
        confirmLabel="Remove"
        busy={actions.isBusy}
        onConfirm={actions.handleDelete}
        onCancel={() => actions.setPendingDeleteImageId(null)}
      />

      <ImageDiscoveryModal
        productId={productId}
        media={apiClient.media}
        isOpen={discoveryOpen}
        onClose={() => setDiscoveryOpen(false)}
        onImageApproved={onRefresh}
      />
    </div>
  );
}
