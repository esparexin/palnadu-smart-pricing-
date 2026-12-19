'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { MobileActionBar, useMobileKeyboardOpen } from '@palnadu/ui/mobile-action-bar';
import {
  PRODUCT_IMAGE_LIMITS,
  type ProductStatus,
  type ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { productPricing } from '@palnadu/ui/pricing-fields';
import { useCatalogueMasters } from '../../hooks/use-catalogue-masters';
import { useProductDraft } from '../../hooks/use-product-draft';
import {
  cleanSpecificationsForSave,
  validateProductCore,
  type ProductFormDraft,
} from '../../lib/dynamic-specs';
import { focusFieldById } from '../../lib/form-auto-advance';
import { extractClipboardImageFiles, filterValidImageFiles } from '../../lib/image-clipboard';
import { uploadStagedImages } from '../../lib/upload-staged-images';
import { NewProductImagesSection, type StagedImage } from '../catalogue/new-product-images-section';
import { ProductCoreFields } from '../catalogue/product-core-fields';

function submitLabel(busy: boolean, progress: string | null, createdId: string | null): string {
  if (busy) return progress || 'Saving...';
  return createdId ? 'Retry Failed Uploads' : 'Create Product';
}

async function createOrReuseDraft(
  createdProductId: string | null,
  draft: ProductFormDraft,
  resolvedFields: ResolvedProductFieldDto[],
  prices: ReturnType<typeof productPricing>,
): Promise<string> {
  if (createdProductId) return createdProductId;
  const created = await apiClient.catalogue.createProduct({
    name: draft.name.trim(),
    slug: draft.slug.trim(),
    templateId: draft.templateId,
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
    specifications: cleanSpecificationsForSave(draft.specifications, resolvedFields),
    variants: draft.variants,
    images: [],
  });
  return created.id;
}

function buildSimilarProductDraft(prev: ProductFormDraft): ProductFormDraft {
  return {
    ...prev,
    name: '',
    slug: '',
    isManualSlug: false,
    model: '',
    modelId: '',
    description: '',
    variants: [],
    pricing: {
      mrpRupees: '',
      offerPriceRupees: '',
      discountType: 'none',
      discountValueInput: '0',
    },
  };
}

function CreateActionsBar({
  onClose,
  onCreated,
  onSaveAndAddSimilar,
  createdProductId,
  isSubmitting,
  uploadProgress,
  keyboardOpen = false,
  mobileBar = false,
}: {
  onClose?: () => void;
  onCreated?: (id: string) => void;
  onSaveAndAddSimilar: () => void;
  createdProductId: string | null;
  isSubmitting: boolean;
  uploadProgress: string | null;
  keyboardOpen?: boolean;
  mobileBar?: boolean;
}) {
  const containerClass = mobileBar
    ? 'flex gap-2'
    : onClose
      ? 'sticky bottom-0 z-10 -mx-4 -mb-4 flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:flex-row sm:justify-end sm:-mx-5 sm:px-5'
      : keyboardOpen
        ? 'flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end'
        : 'hidden md:flex flex-row justify-end gap-2 pt-2';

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
          className={`min-h-11 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50 ${mobileBar ? 'flex-1' : 'px-5'}`}
        >
          Open Product &rarr;
        </Link>
      ) : !mobileBar ? (
        onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
        ) : (
          <Link
            href="/admin/products"
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
        )
      ) : null}
      {!createdProductId && (
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onSaveAndAddSimilar}
          className="min-h-11 rounded-lg border border-emerald-600 bg-white px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
        >
          Save &amp; Add Similar
        </button>
      )}
      <button
        type="submit"
        form={mobileBar ? 'product-create-form' : undefined}
        disabled={isSubmitting}
        className={`min-h-11 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 ${mobileBar ? 'flex-1 shadow-sm' : ''}`}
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
  onSavedSimilar,
}: {
  initialDraft?: ProductFormDraft | null;
  duplicateFromId?: string | null;
  onClose?: () => void;
  onCreated?: (id: string) => void;
  onSavedSimilar?: () => void;
}) {
  const router = useRouter();
  const {
    brands,
    categories,
    units,
    models,
    templates,
    mastersError,
    reloadMasters,
    addBrand,
    addCategory,
  } = useCatalogueMasters();
  const {
    draft,
    setDraft,
    setField,
    updateName,
    updateSlug,
    toggleCategory,
    toggleCompatibleModel,
  } = useProductDraft(initialDraft, duplicateFromId);
  const [resolvedFields, setResolvedFields] = useState<ResolvedProductFieldDto[]>([]);
  const [status, setStatus] = useState<ProductStatus>('draft');
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([]);
  const [createdProductId, setCreatedProductId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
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

  const handleFormPaste = (e: React.ClipboardEvent<HTMLFormElement>) => {
    if (fieldsLocked) return;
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
      if (keepSimilar) {
        resetForSimilar(draft.name.trim());
        return;
      }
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitProduct(false);
  };

  return (
    <div
      className={`${onClose ? 'w-full' : 'max-w-6xl'} space-y-3 ${!onClose && !keyboardOpen ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-4' : ''}`}
    >
      {!onClose && (
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-bold text-2xl text-slate-900 tracking-tight">
              {initialDraft || duplicateFromId ? 'Duplicate Product' : 'Create Product'}
            </h1>
            <p className="mt-0.5 text-xs text-slate-600">
              Enter product name, category fields, and optional pricing or quote details.
            </p>
          </div>
          <Link
            href="/admin/products"
            className="touch-target rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-xs text-slate-700 hover:bg-slate-50"
          >
            &larr; Back
          </Link>
        </div>
      )}

      {mastersError && (
        <InlineAlert
          tone="error"
          message={`Unable to load brands/categories: ${mastersError}`}
          action={{ label: 'Retry', onClick: () => void reloadMasters() }}
        />
      )}
      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}
      {statusNotice && (
        <InlineAlert
          tone="success"
          message={statusNotice}
          onDismiss={() => setStatusNotice(null)}
        />
      )}
      {uploadProgress && <InlineAlert tone="info" message={uploadProgress} />}

      <form
        id="product-create-form"
        onSubmit={handleSubmit}
        onPaste={handleFormPaste}
        onChangeCapture={activity.markDirty}
        className="space-y-4"
      >
        <ProductCoreFields
          name={draft.name}
          onNameChange={updateName}
          slug={draft.slug}
          onSlugChange={updateSlug}
          brandId={draft.brandId}
          onBrandChange={(v) => setField('brandId', v)}
          brands={brands}
          onBrandCreated={addBrand}
          categories={categories}
          selectedCategoryIds={draft.selectedCategoryIds}
          onCategoryToggle={toggleCategory}
          onQuickPreset={(categoryId, specDefaults) => {
            setDraft((prev) => ({
              ...prev,
              selectedCategoryIds: [categoryId],
              specifications: { ...specDefaults },
            }));
            focusFieldById('p-name');
          }}
          onClearPreset={() => {
            setDraft((prev) => ({
              ...prev,
              selectedCategoryIds: [],
              specifications: {},
            }));
          }}
          onCategoryCreated={addCategory}
          templates={templates}
          templateId={draft.templateId}
          onTemplateIdChange={(v) => setField('templateId', v)}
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
          onMasterReload={reloadMasters}
          specifications={draft.specifications}
          onSpecificationsChange={(v) => setField('specifications', v)}
          onFieldsLoaded={setResolvedFields}
          description={draft.description}
          onDescriptionChange={(v) => setField('description', v)}
          pricing={draft.pricing}
          onPricingChange={(v) => setField('pricing', v)}
          status={status}
          onStatusChange={setStatus}
          imagesCount={stagedImages.length}
          imagesSlot={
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
          }
          disabled={fieldsLocked}
        />

        <CreateActionsBar
          onClose={onClose}
          onCreated={onCreated}
          onSaveAndAddSimilar={() => void submitProduct(true)}
          createdProductId={createdProductId}
          isSubmitting={isSubmitting}
          uploadProgress={uploadProgress}
          keyboardOpen={keyboardOpen}
        />
      </form>

      <MobileActionBar ariaLabel="Create product actions" visible={!onClose} hideOnKeyboard>
        <CreateActionsBar
          onCreated={onCreated}
          onSaveAndAddSimilar={() => void submitProduct(true)}
          createdProductId={createdProductId}
          isSubmitting={isSubmitting}
          uploadProgress={uploadProgress}
          mobileBar
        />
      </MobileActionBar>
    </div>
  );
}
