'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@palnadu/api-client';
import { type ProductStatus, type ResolvedProductFieldDto } from '@palnadu/contracts';
import { productPricing } from '@palnadu/ui/pricing-fields';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import type { StagedImage } from '../components/catalogue/new-product-images-section';
import { validateProductCore, type ProductFormDraft } from '../lib/dynamic-specs';
import { focusFieldById } from '../lib/form-auto-advance';
import { extractClipboardImageFiles, filterValidImageFiles } from '../lib/image-clipboard';
import {
  appendStagedImages,
  buildSimilarProductDraft,
  createOrReuseDraft,
  removeStagedImage,
} from '../lib/product-create-helpers';
import { uploadStagedImages } from '../lib/upload-staged-images';

export function useProductCreateSubmit(params: {
  draft: ProductFormDraft;
  setDraft: React.Dispatch<React.SetStateAction<ProductFormDraft>>;
  resolvedFields: ResolvedProductFieldDto[];
  onCreated?: (id: string) => void;
  onSavedSimilar?: () => void;
}) {
  const router = useRouter();
  const { draft, setDraft, resolvedFields, onCreated, onSavedSimilar } = params;
  const [status, setStatus] = useState<ProductStatus>('draft');
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAddImages = (files: File[]) => {
    activity.markDirty();
    setStagedImages((prev) => appendStagedImages(prev, files));
  };

  const handleRemoveImage = (id: string) => {
    setStagedImages((prev) => removeStagedImage(prev, id));
  };

  const handleFormPaste = (e: React.ClipboardEvent<HTMLFormElement>, locked: boolean) => {
    if (locked) return;
    const rawFiles = extractClipboardImageFiles(e.clipboardData);
    if (rawFiles.length === 0) return;
    e.preventDefault();
    const { validFiles, notice } = filterValidImageFiles(rawFiles, stagedImages.length);
    if (notice) setError(notice);
    if (validFiles.length > 0) {
      handleAddImages(validFiles);
      setStatusNotice(`Added ${validFiles.length} image(s) from clipboard.`);
    }
  };

  const resetForSimilar = (savedName: string) => {
    stagedImages.forEach((img) => {
      if (img.previewUrl) URL.revokeObjectURL(img.previewUrl);
    });
    setStagedImages([]);
    setCreatedProductId(null);
    setDraft(buildSimilarProductDraft);
    activity.markSaved();
    setStatusNotice(`Saved "${savedName}". Ready for next similar product.`);
    onSavedSimilar?.();
    focusFieldById('p-name');
  };

  const submitProduct = async (keepSimilar: boolean) => {
    if (submitLock.current) return;
    setError(null);
    setStatusNotice(null);
    const prices = productPricing(draft.pricing);
    const validationErr = validateProductCore({
      name: draft.name,
      slug: draft.slug,
      requireSlug: true,
      status,
      imageCount: stagedImages.length,
      mrpPaise: prices.mrpPaise,
      offerPricePaise: prices.offerPricePaise,
      fields: resolvedFields,
      specifications: draft.specifications,
    });
    if (validationErr) return setError(validationErr);

    submitLock.current = true;
    setIsSubmitting(true);
    setUploadProgress('Creating product...');
    try {
      const targetId = await createOrReuseDraft(createdProductId, draft, resolvedFields, prices);
      setCreatedProductId(targetId);

      const ok = await uploadStagedImages({
        productId: targetId,
        images: stagedImages,
        setImages: setStagedImages,
        setProgress: setUploadProgress,
      });
      if (!ok) {
        return setError('Draft saved, but some images failed to upload. Review errors and retry.');
      }
      if (status === 'published') {
        setUploadProgress('Publishing product...');
        await apiClient.catalogue.updateProduct(targetId, { status: 'published' });
      }
      if (keepSimilar) return resetForSimilar(draft.name.trim());
      activity.markSaved();
      if (onCreated) onCreated(targetId);
      else router.push('/admin/products');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  return {
    status,
    setStatus,
    stagedImages,
    setStagedImages,
    createdProductId,
    isSubmitting,
    uploadProgress,
    statusNotice,
    setStatusNotice,
    error,
    setError,
    markDirty: activity.markDirty,
    handleAddImages,
    handleRemoveImage,
    handleFormPaste,
    submitProduct,
  };
}
