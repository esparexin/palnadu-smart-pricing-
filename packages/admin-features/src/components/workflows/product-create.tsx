'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { useRouter } from 'next/navigation';
import {
  PRODUCT_IMAGE_LIMITS,
  type BrandResponse,
  type CategoryResponse,
  type ProductStatus,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { PricingFields, productPricing, type PricingState } from '@palnadu/ui/pricing-fields';
import { ProductClassificationSection } from '../catalogue/product-classification-section';
import { MasterInfoSection } from '../catalogue/master-info-section';
import { NewProductImagesSection, type StagedImage } from '../catalogue/new-product-images-section';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function submitButtonLabel(
  isSubmitting: boolean,
  uploadProgress: string | null,
  createdProductId: string | null,
): string {
  if (isSubmitting) return uploadProgress || 'Saving...';
  return createdProductId ? 'Retry Failed Uploads' : 'Save & Create Product';
}

export default function ProductCreateWorkflow({
  onClose,
  onCreated,
}: {
  onClose?: () => void;
  onCreated?: (id: string) => void;
}) {
  const router = useRouter();
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [isManualSlug, setIsManualSlug] = useState(false);
  const [model, setModel] = useState('');
  const [unit, setUnit] = useState('piece');
  const [description, setDescription] = useState('');
  const [brandId, setBrandId] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [status, setStatus] = useState<ProductStatus>('draft');
  const [pricing, setPricing] = useState<PricingState>({
    mrpRupees: '',
    offerPriceRupees: '',
    discountType: 'none',
    discountValueInput: '0',
  });
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiClient.catalogue.listBrands({ limit: 100 }),
      apiClient.catalogue.listCategories({ limit: 100 }),
    ]).then(([bRes, cRes]) => {
      setBrands(bRes.items);
      setCategories(cRes.items);
    });
  }, []);

  const handleAddImages = (files: File[]) => {
    activity.markDirty();
    setStagedImages((prev) => {
      const remainingSlots = PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT - prev.length;
      if (remainingSlots <= 0) return prev;
      const toAdd = files.slice(0, remainingSlots).map((file, idx) => ({
        id: `${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        altText: '',
        isPrimary: prev.length === 0 && idx === 0,
        status: 'pending' as const,
      }));
      return [...prev, ...toAdd];
    });
  };

  const handleRemoveImage = (id: string) => {
    setStagedImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((i) => i.id !== id);
      if (target?.isPrimary && next.length > 0 && next[0]) {
        next[0].isPrimary = true;
      }
      return next;
    });
  };

  const handleSetPrimary = (id: string) => {
    setStagedImages((prev) => prev.map((img) => ({ ...img, isPrimary: img.id === id })));
  };

  const handleUpdateAltText = (id: string, altText: string) => {
    setStagedImages((prev) => prev.map((img) => (img.id === id ? { ...img, altText } : img)));
  };

  const uploadStagedImages = async (productId: string): Promise<boolean> => {
    let allSucceeded = true;
    for (let i = 0; i < stagedImages.length; i++) {
      const item = stagedImages[i];
      if (!item || item.status === 'success') continue;
      setUploadProgress(`Uploading image ${i + 1} of ${stagedImages.length}...`);
      setStagedImages((prev) =>
        prev.map((img) => (img.id === item.id ? { ...img, status: 'uploading' } : img)),
      );
      try {
        await apiClient.media.uploadProductImage(productId, item.file, {
          altText: item.altText || undefined,
          isPrimary: item.isPrimary,
        });
        setStagedImages((prev) =>
          prev.map((img) => (img.id === item.id ? { ...img, status: 'success' } : img)),
        );
      } catch (err: unknown) {
        allSucceeded = false;
        const msg = err instanceof Error ? err.message : 'Upload failed';
        setStagedImages((prev) =>
          prev.map((img) =>
            img.id === item.id ? { ...img, status: 'error', errorMessage: msg } : img,
          ),
        );
      }
    }
    return allSucceeded;
  };

  const saveDraft = async (prices: ReturnType<typeof productPricing>) => {
    if (createdProductId) return createdProductId;
    const created = await apiClient.catalogue.createProduct({
      name: name.trim(),
      slug: slug.trim(),
      model: model.trim() || null,
      unit: unit.trim() || 'piece',
      description: description.trim() || null,
      brandId: brandId.trim() || null,
      categoryIds: selectedCategoryIds,
      status: 'draft',
      ...prices,
      specifications: {},
      variants: [],
      images: [],
    });
    setCreatedProductId(created.id);
    return created.id;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);
    if (!name.trim() || !slug.trim()) {
      setError('Product name and slug are required.');
      return;
    }
    const prices = productPricing(pricing);
    const { mrpPaise, offerPricePaise } = prices;
    if (mrpPaise > 0 && offerPricePaise > mrpPaise) {
      setError('Offer price cannot exceed MRP.');
      return;
    }
    if (status === 'published' && stagedImages.length < PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED) {
      setError(
        `Published products require at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} images. Please add more images or select Draft status.`,
      );
      return;
    }

    submitLock.current = true;
    setIsSubmitting(true);
    try {
      const targetId = await saveDraft(prices);
      const allUploaded = await uploadStagedImages(targetId);
      if (allUploaded) {
        if (
          status === 'published' &&
          stagedImages.length >= PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED
        ) {
          await apiClient.catalogue.updateProduct(targetId, { status: 'published' });
        }
        activity.markSaved();
        if (onCreated) onCreated(targetId);
        else router.push(`/admin/products/${targetId}`);
      } else {
        setError(
          'Product draft saved, but some images failed to upload. Review errors below and retry.',
        );
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-2xl text-slate-900 tracking-tight">Create Product</h1>
          <p className="mt-1 text-xs text-slate-600">
            Define specifications, pricing, and attach product images.
          </p>
        </div>
        {!onClose && (
          <Link
            href="/admin/products"
            className="touch-target rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-xs text-slate-700 hover:bg-slate-50"
          >
            &larr; Back
          </Link>
        )}
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4 text-xs text-red-800" role="alert">
          {error}
        </div>
      )}
      {uploadProgress && (
        <div className="rounded-md bg-blue-50 p-3 text-xs text-blue-800 animate-pulse font-medium">
          {uploadProgress}
        </div>
      )}

      <form
        id="product-create-form"
        onSubmit={handleSubmit}
        onChangeCapture={activity.markDirty}
        className="space-y-6"
      >
        <MasterInfoSection
          name={name}
          onNameChange={(v) => {
            setName(v);
            if (!isManualSlug) setSlug(slugify(v));
          }}
          slug={slug}
          onSlugChange={(v) => {
            setIsManualSlug(v.trim().length > 0);
            setSlug(slugify(v));
          }}
          model={model}
          onModelChange={setModel}
          unit={unit}
          onUnitChange={setUnit}
          description={description}
          onDescriptionChange={setDescription}
          disabled={isSubmitting || Boolean(createdProductId)}
        />

        <ProductClassificationSection
          brandId={brandId}
          onBrandChange={setBrandId}
          brands={brands}
          status={status}
          onStatusChange={setStatus}
          categories={categories}
          selectedCategoryIds={selectedCategoryIds}
          onCategoryToggle={(id) =>
            setSelectedCategoryIds((prev) =>
              prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
            )
          }
          onSelectAllCategories={() => {
            activity.markDirty();
            setSelectedCategoryIds(categories.map((c) => c.id));
          }}
          onDeselectAllCategories={() => {
            activity.markDirty();
            setSelectedCategoryIds([]);
          }}
        />

        <PricingFields value={pricing} onChange={setPricing} />

        <NewProductImagesSection
          stagedImages={stagedImages}
          onAddImages={handleAddImages}
          onRemoveImage={handleRemoveImage}
          onSetPrimary={handleSetPrimary}
          onUpdateAltText={handleUpdateAltText}
          disabled={isSubmitting}
        />

        <div
          className={
            onClose
              ? 'sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:flex-row sm:justify-end'
              : 'hidden md:flex flex-row justify-end gap-3 pt-2'
          }
        >
          {createdProductId ? (
            <Link
              href={`/admin/products/${createdProductId}`}
              onClick={(event) => {
                if (onCreated && createdProductId) {
                  event.preventDefault();
                  onCreated(createdProductId);
                }
              }}
              className="touch-target rounded-md border border-slate-300 bg-white px-5 py-2.5 font-medium text-sm text-slate-700 hover:bg-slate-50 text-center"
            >
              Proceed to Product Details &rarr;
            </Link>
          ) : !onClose ? (
            <Link
              href="/admin/products"
              className="touch-target rounded-md border border-slate-300 bg-white px-5 py-2.5 font-medium text-sm text-slate-700 hover:bg-slate-50 text-center"
            >
              Cancel
            </Link>
          ) : null}
          <button
            type="submit"
            disabled={isSubmitting}
            className="touch-target rounded-md bg-emerald-600 px-6 py-2.5 font-semibold text-sm text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {submitButtonLabel(isSubmitting, uploadProgress, createdProductId)}
          </button>
        </div>
      </form>

      {!onClose && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 p-3.5 shadow-lg backdrop-blur pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          <div className="flex gap-2">
            {createdProductId && (
              <Link
                href={`/admin/products/${createdProductId}`}
                className="touch-target inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-medium text-sm text-slate-700"
              >
                Open Details
              </Link>
            )}
            <button
              type="submit"
              form="product-create-form"
              disabled={isSubmitting}
              className="touch-target flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitButtonLabel(isSubmitting, uploadProgress, createdProductId)}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
