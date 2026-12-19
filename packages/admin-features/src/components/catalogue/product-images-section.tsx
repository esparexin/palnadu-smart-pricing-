'use client';

import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import React, { useState } from 'react';
import { PRODUCT_IMAGE_LIMITS, type ImageResponse, type ProductStatus } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { extractClipboardImageFiles, filterValidImageFiles } from '../../lib/image-clipboard';
import { AddImageForm } from './add-image-form';
import { ImageDiscoveryModal } from './image-discovery-modal';
import { ProductImageCard } from './product-image-card';

export interface ProductImagesSectionProps {
  productId: string;
  images: ImageResponse[];
  onRefresh: () => void;
  productStatus?: ProductStatus;
}

function ImageCountNotice({ status, count }: { status: ProductStatus; count: number }) {
  if (count >= PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED) return null;
  if (status === 'published') {
    return (
      <InlineAlert
        tone="warning"
        message={`Published products require at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} images (currently ${count}).`}
      />
    );
  }
  return null;
}

export function ProductImagesSection({
  productId,
  images,
  onRefresh,
  productStatus = 'draft',
}: ProductImagesSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [replacingImageId, setReplacingImageId] = useState<string | null>(null);
  const [replacingAltText, setReplacingAltText] = useState('');
  const [isDiscoveryOpen, setIsDiscoveryOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useWorkflowActivity(isBusy);

  const atMax = images.length >= PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT;
  const editingImage = isAdding || Boolean(replacingImageId);
  const addDisabled = atMax || isBusy;
  const limitTitle = atMax
    ? `Maximum ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images reached`
    : undefined;
  const isDeleteBlocked =
    productStatus === 'published' && images.length <= PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED;

  const [pendingDeleteImageId, setPendingDeleteImageId] = useState<string | null>(null);

  const requestDelete = (imageId: string) => {
    setActionError(null);
    if (isDeleteBlocked) {
      setActionError(
        `Cannot delete: Published products require at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} images.`,
      );
      return;
    }
    setPendingDeleteImageId(imageId);
  };

  const handleDelete = async () => {
    if (!pendingDeleteImageId) return;
    setIsBusy(true);
    try {
      await apiClient.catalogue.deleteImage(productId, pendingDeleteImageId);
      setPendingDeleteImageId(null);
      onRefresh();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete image');
      setPendingDeleteImageId(null);
    } finally {
      setIsBusy(false);
    }
  };

  const handleSetPrimary = async (imageId: string) => {
    setActionError(null);
    setIsBusy(true);
    try {
      await apiClient.catalogue.updateImage(productId, imageId, { isPrimary: true });
      onRefresh();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to set primary image');
    } finally {
      setIsBusy(false);
    }
  };

  const handleMove = async (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= images.length) return;
    setActionError(null);
    setIsBusy(true);
    try {
      await Promise.all([
        apiClient.catalogue.updateImage(productId, images[index].id, { sortOrder: target }),
        apiClient.catalogue.updateImage(productId, images[target].id, { sortOrder: index }),
      ]);
      onRefresh();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to reorder images');
    } finally {
      setIsBusy(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (addDisabled) return;
    const rawFiles = extractClipboardImageFiles(e.clipboardData);
    if (rawFiles.length === 0) return;
    e.preventDefault();
    const { validFiles, notice } = filterValidImageFiles(rawFiles, images.length);
    if (notice) setActionError(notice);
    if (validFiles.length === 0) return;
    setIsBusy(true);
    try {
      for (let i = 0; i < validFiles.length; i += 1) {
        await apiClient.media.uploadProductImage(productId, validFiles[i], {
          altText: '',
          isPrimary: images.length === 0 && i === 0,
        });
      }
      onRefresh();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : 'Failed to upload pasted image');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      onPaste={(e) => void handlePaste(e)}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-base text-slate-900">Product Media &amp; Images</h3>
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
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={addDisabled}
            onClick={() => setIsDiscoveryOpen(true)}
            title={limitTitle}
            className="touch-target rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Auto-Discover
          </button>
          {!editingImage && (
            <button
              type="button"
              disabled={addDisabled}
              onClick={() => setIsAdding(true)}
              title={limitTitle}
              className="touch-target rounded-lg border border-emerald-600 bg-white px-3 py-1.5 font-semibold text-xs text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
            >
              + Add Image
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <InlineAlert tone="error" message={actionError} onDismiss={() => setActionError(null)} />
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
        <p className="text-xs text-slate-400 italic">No images attached to this product.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {images.map((img, idx) => (
            <ProductImageCard
              key={img.id}
              img={img}
              idx={idx}
              total={images.length}
              isBusy={isBusy}
              isDeleteBlocked={isDeleteBlocked}
              onSetPrimary={handleSetPrimary}
              onMove={handleMove}
              onReplace={(id, alt) => {
                setReplacingImageId(id);
                setReplacingAltText(alt);
              }}
              onDelete={requestDelete}
            />
          ))}
        </div>
      )}

      <ImageDiscoveryModal
        productId={productId}
        isOpen={isDiscoveryOpen}
        onClose={() => setIsDiscoveryOpen(false)}
        onImageApproved={onRefresh}
      />
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteImageId)}
        title="Remove Image"
        message="Are you sure you want to remove this image?"
        confirmLabel="Remove"
        busy={isBusy}
        onConfirm={handleDelete}
        onCancel={() => setPendingDeleteImageId(null)}
      />
    </div>
  );
}
