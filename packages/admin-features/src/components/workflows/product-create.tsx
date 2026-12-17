'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { MobileActionBar, useMobileKeyboardOpen } from '@palnadu/ui/mobile-action-bar';
import {
  PRODUCT_IMAGE_LIMITS,
  type CategoryAttributeDto,
  type ProductStatus,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { PricingFields, productPricing } from '@palnadu/ui/pricing-fields';
import { useCatalogueMasters } from '../../hooks/use-catalogue-masters';
import { useProductDraft } from '../../hooks/use-product-draft';
import {
  cleanSpecificationsForSave,
  validateDynamicRequiredSpecs,
  type ProductFormDraft,
} from '../../lib/dynamic-specs';
import { uploadStagedImages } from '../../lib/upload-staged-images';
import { ProductClassificationSection } from '../catalogue/product-classification-section';
import { MasterInfoSection } from '../catalogue/master-info-section';
import { MasterUnitModelFields } from '../catalogue/master-unit-model-fields';
import { ProductSpecsSection } from '../catalogue/product-specs-section';
import { NewProductImagesSection, type StagedImage } from '../catalogue/new-product-images-section';

function submitLabel(busy: boolean, progress: string | null, createdId: string | null): string {
  if (busy) return progress || 'Saving...';
  return createdId ? 'Retry Failed Uploads' : 'Save & Create Product';
}

function validateDraftBeforeSave(
  draft: ProductFormDraft,
  dynamicAttrs: CategoryAttributeDto[],
  status: ProductStatus,
  imageCount: number,
): { error?: string; prices?: ReturnType<typeof productPricing> } {
  if (!draft.name.trim() || !draft.slug.trim()) {
    return { error: 'Product name and slug are required.' };
  }
  const specError = validateDynamicRequiredSpecs(dynamicAttrs, draft.specifications);
  if (specError) return { error: specError };

  const prices = productPricing(draft.pricing);
  if (prices.mrpPaise > 0 && prices.offerPricePaise > prices.mrpPaise) {
    return { error: 'Offer price cannot exceed MRP.' };
  }
  if (status === 'published' && imageCount < PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED) {
    return {
      error: `Published products require at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} images. Select Draft or add images.`,
    };
  }
  return { prices };
}

async function createOrReuseDraft(
  createdProductId: string | null,
  draft: ProductFormDraft,
  dynamicAttrs: CategoryAttributeDto[],
  prices: ReturnType<typeof productPricing>,
): Promise<string> {
  if (createdProductId) return createdProductId;
  const created = await apiClient.catalogue.createProduct({
    name: draft.name.trim(),
    slug: draft.slug.trim(),
    model: draft.model.trim() || null,
    modelId: draft.modelId || null,
    unit: draft.unit.trim() || 'piece',
    unitId: draft.unitId || null,
    compatibleModelIds: draft.compatibleModelIds,
    description: draft.description.trim() || null,
    brandId: draft.brandId.trim() || null,
    categoryIds: draft.selectedCategoryIds,
    status: 'draft',
    ...prices,
    specifications: cleanSpecificationsForSave(draft.specifications, dynamicAttrs),
    variants: [],
    images: [],
  });
  return created.id;
}

function CreateActionsBar({
  onClose,
  onCreated,
  createdProductId,
  isSubmitting,
  uploadProgress,
  keyboardOpen = false,
  mobileBar = false,
}: {
  onClose?: () => void;
  onCreated?: (id: string) => void;
  createdProductId: string | null;
  isSubmitting: boolean;
  uploadProgress: string | null;
  keyboardOpen?: boolean;
  mobileBar?: boolean;
}) {
  const containerClass = mobileBar
    ? 'flex gap-2'
    : onClose
      ? 'sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:flex-row sm:justify-end'
      : keyboardOpen
        ? 'flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end'
        : 'hidden md:flex flex-row justify-end gap-3 pt-2';

  return (
    <div className={containerClass}>
      {createdProductId ? (
        <Link
          href={`/admin/products/${createdProductId}`}
          onClick={(e) => {
            if (onCreated) {
              e.preventDefault();
              onCreated(createdProductId);
            }
          }}
          className={`touch-target rounded-md border border-slate-300 bg-white px-4 py-2.5 font-medium text-sm text-slate-700 hover:bg-slate-50 text-center ${mobileBar ? 'flex-1' : 'px-5'}`}
        >
          Proceed to Product Details &rarr;
        </Link>
      ) : !onClose && !mobileBar ? (
        <Link
          href="/admin/products"
          className="touch-target rounded-md border border-slate-300 bg-white px-5 py-2.5 font-medium text-sm text-slate-700 hover:bg-slate-50 text-center"
        >
          Cancel
        </Link>
      ) : null}
      <button
        type="submit"
        form={mobileBar ? 'product-create-form' : undefined}
        disabled={isSubmitting}
        className={`touch-target rounded-md bg-emerald-600 px-6 py-2.5 font-semibold text-sm text-white hover:bg-emerald-700 disabled:opacity-50 ${mobileBar ? 'flex-1 shadow-sm' : ''}`}
      >
        {submitLabel(isSubmitting, uploadProgress, createdProductId)}
      </button>
    </div>
  );
}

export default function ProductCreateWorkflow({
  initialDraft,
  duplicateFromId,
  onClose,
  onCreated,
}: {
  initialDraft?: ProductFormDraft | null;
  duplicateFromId?: string | null;
  onClose?: () => void;
  onCreated?: (id: string) => void;
}) {
  const router = useRouter();
  const { brands, categories, units, models, reloadMasters, addBrand, addCategory } =
    useCatalogueMasters();
  const {
    draft,
    setDraft,
    setField,
    updateName,
    updateSlug,
    toggleCategory,
    toggleCompatibleModel,
  } = useProductDraft(initialDraft, duplicateFromId);
  const [dynamicAttrs, setDynamicAttrs] = useState<CategoryAttributeDto[]>([]);
  const [status, setStatus] = useState<ProductStatus>('draft');
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const keyboardOpen = useMobileKeyboardOpen(!onClose);
  const fieldsLocked = isSubmitting || Boolean(createdProductId);

  const handleAddImages = (files: File[]) => {
    activity.markDirty();
    setStagedImages((prev) => {
      const slots = PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT - prev.length;
      if (slots <= 0) return prev;
      return [
        ...prev,
        ...files.slice(0, slots).map((file, idx) => ({
          id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
          file,
          previewUrl: URL.createObjectURL(file),
          altText: '',
          isPrimary: prev.length === 0 && idx === 0,
          status: 'pending' as const,
        })),
      ];
    });
  };

  const handleRemoveImage = (id: string) => {
    setStagedImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((i) => i.id !== id);
      if (target?.isPrimary && next[0]) next[0].isPrimary = true;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);
    const check = validateDraftBeforeSave(draft, dynamicAttrs, status, stagedImages.length);
    if (check.error || !check.prices) return setError(check.error ?? 'Invalid form data.');

    submitLock.current = true;
    setIsSubmitting(true);
    try {
      const targetId = await createOrReuseDraft(
        createdProductId,
        draft,
        dynamicAttrs,
        check.prices,
      );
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
        await apiClient.catalogue.updateProduct(targetId, { status: 'published' });
      }
      activity.markSaved();
      if (onCreated) onCreated(targetId);
      else router.push(`/admin/products/${targetId}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Operation failed');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <div
      className={`max-w-4xl space-y-6 ${!onClose && !keyboardOpen ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-4' : 'pb-4'}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-bold text-2xl text-slate-900 tracking-tight">
            {initialDraft || duplicateFromId ? 'Duplicate Product' : 'Create Product'}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Configure master details, dynamic category attributes, pricing, and images.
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
        <ProductClassificationSection
          brandId={draft.brandId}
          onBrandChange={(v) => setField('brandId', v)}
          brands={brands}
          onBrandCreated={addBrand}
          status={status}
          onStatusChange={setStatus}
          categories={categories}
          selectedCategoryIds={draft.selectedCategoryIds}
          onCategoryToggle={toggleCategory}
          onCategoryCreated={addCategory}
          disabled={fieldsLocked}
        />

        <MasterInfoSection
          name={draft.name}
          onNameChange={updateName}
          slug={draft.slug}
          onSlugChange={updateSlug}
          description={draft.description}
          onDescriptionChange={(v) => setField('description', v)}
          disabled={fieldsLocked}
        >
          <MasterUnitModelFields
            unit={draft.unit}
            unitId={draft.unitId}
            onUnitChange={(u, uid) => setDraft((p) => ({ ...p, unit: u, unitId: uid }))}
            model={draft.model}
            modelId={draft.modelId}
            onModelChange={(m, mid) => setDraft((p) => ({ ...p, model: m, modelId: mid }))}
            compatibleModelIds={draft.compatibleModelIds}
            onCompatibleToggle={toggleCompatibleModel}
            units={units}
            models={models}
            brands={brands}
            brandId={draft.brandId}
            primaryCategoryId={draft.selectedCategoryIds[0]}
            onMasterReload={reloadMasters}
            disabled={fieldsLocked}
          />
        </MasterInfoSection>

        <ProductSpecsSection
          selectedCategoryIds={draft.selectedCategoryIds}
          categories={categories}
          units={units}
          brands={brands}
          specifications={draft.specifications}
          onChange={(v) => setField('specifications', v)}
          onAttributesLoaded={setDynamicAttrs}
          disabled={fieldsLocked}
        />

        <PricingFields value={draft.pricing} onChange={(v) => setField('pricing', v)} />

        <NewProductImagesSection
          stagedImages={stagedImages}
          onAddImages={handleAddImages}
          onRemoveImage={handleRemoveImage}
          onSetPrimary={(id) =>
            setStagedImages((prev) => prev.map((img) => ({ ...img, isPrimary: img.id === id })))
          }
          onUpdateAltText={(id, alt) =>
            setStagedImages((prev) =>
              prev.map((img) => (img.id === id ? { ...img, altText: alt } : img)),
            )
          }
          disabled={isSubmitting}
        />

        <CreateActionsBar
          onClose={onClose}
          onCreated={onCreated}
          createdProductId={createdProductId}
          isSubmitting={isSubmitting}
          uploadProgress={uploadProgress}
          keyboardOpen={keyboardOpen}
        />
      </form>

      <MobileActionBar ariaLabel="Create product actions" visible={!onClose} hideOnKeyboard>
        <CreateActionsBar
          onCreated={onCreated}
          createdProductId={createdProductId}
          isSubmitting={isSubmitting}
          uploadProgress={uploadProgress}
          mobileBar
        />
      </MobileActionBar>
    </div>
  );
}
