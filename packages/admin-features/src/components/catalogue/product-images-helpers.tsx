'use client';

import React, { useState } from 'react';
import { PRODUCT_IMAGE_LIMITS, type ImageResponse, type ProductStatus } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { extractClipboardImageFiles, filterValidImageFiles } from '../../lib/image-clipboard';

export function ImageCountNotice({ status, count }: { status: ProductStatus; count: number }) {
  if (count >= PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED || status !== 'published') return null;
  return (
    <InlineAlert
      tone="warning"
      message={`Published products require at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} images (currently ${count}).`}
    />
  );
}

export function useProductImagesActions(
  productId: string,
  images: ImageResponse[],
  productStatus: ProductStatus,
  onRefresh: () => void,
) {
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [pendingDeleteImageId, setPendingDeleteImageId] = useState<string | null>(null);
  useWorkflowActivity(isBusy);

  const atMax = images.length >= PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT;
  const addDisabled = atMax || isBusy;
  const isDeleteBlocked =
    productStatus === 'published' && images.length <= PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED;

  const runMutation = async (fn: () => Promise<unknown>, fallbackError: string) => {
    setActionError(null);
    setIsBusy(true);
    try {
      await fn();
      onRefresh();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : fallbackError);
    } finally {
      setIsBusy(false);
    }
  };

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
    await runMutation(async () => {
      await apiClient.catalogue.deleteImage(productId, pendingDeleteImageId);
      setPendingDeleteImageId(null);
    }, 'Failed to delete image');
    setPendingDeleteImageId(null);
  };

  const handleSetPrimary = (imageId: string) =>
    runMutation(
      () => apiClient.catalogue.updateImage(productId, imageId, { isPrimary: true }),
      'Failed to set primary image',
    );

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= images.length) return Promise.resolve();
    return runMutation(
      () =>
        Promise.all([
          apiClient.catalogue.updateImage(productId, images[index].id, { sortOrder: target }),
          apiClient.catalogue.updateImage(productId, images[target].id, { sortOrder: index }),
        ]),
      'Failed to reorder images',
    );
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (addDisabled) return;
    const rawFiles = extractClipboardImageFiles(e.clipboardData);
    if (rawFiles.length === 0) return;
    e.preventDefault();
    const { validFiles, notice } = filterValidImageFiles(rawFiles, images.length);
    if (notice) setActionError(notice);
    if (validFiles.length === 0) return;
    await runMutation(async () => {
      for (let i = 0; i < validFiles.length; i += 1) {
        await apiClient.media.uploadProductImage(productId, validFiles[i], {
          altText: '',
          isPrimary: images.length === 0 && i === 0,
        });
      }
    }, 'Failed to upload pasted image');
  };

  return {
    actionError,
    setActionError,
    isBusy,
    atMax,
    addDisabled,
    isDeleteBlocked,
    pendingDeleteImageId,
    setPendingDeleteImageId,
    requestDelete,
    handleDelete,
    handleSetPrimary,
    handleMove,
    handlePaste,
  };
}
