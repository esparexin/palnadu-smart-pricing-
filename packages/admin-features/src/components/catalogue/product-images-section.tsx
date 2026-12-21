'use client';

import React, { useState } from 'react';
import type { ImageResponse, ProductStatus } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { ImageDiscoveryModal } from '@palnadu/ui/image-discovery-modal';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { AddImageForm } from './add-image-form';
import { ProductImageCard } from './product-image-card';
import { ProductImagesHeader } from './product-images-header';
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

  return (
    <div
      onPaste={(e) => void actions.handlePaste(e)}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <ProductImagesHeader
        imagesCount={images.length}
        productStatus={productStatus}
        editingImage={editingImage}
        addDisabled={actions.addDisabled}
        atMax={actions.atMax}
        onDiscover={() => setDiscoveryOpen(true)}
        onAdd={() => setIsAdding(true)}
      />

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
        <p className="text-xs italic text-ink-muted">No images attached to this product.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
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
