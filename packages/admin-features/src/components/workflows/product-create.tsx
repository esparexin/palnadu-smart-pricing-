'use client';

import React, { useState } from 'react';
import type { ResolvedProductFieldDto } from '@palnadu/contracts';
import { useMobileKeyboardOpen } from '@palnadu/ui/mobile-action-bar';
import { useCatalogueMasters } from '../../hooks/use-catalogue-masters';
import { useProductCreateSubmit } from '../../hooks/use-product-create-submit';
import { useProductDraft } from '../../hooks/use-product-draft';
import type { ProductFormDraft } from '../../lib/dynamic-specs';
import { ProductCoreFields } from '../catalogue/product-core-fields';
import { CreateActionsBar, ProductCreateMobileBar } from './product-create-actions';
import {
  buildPresetCallbacks,
  ProductCreateHeaderAlerts,
  ProductCreateImagesSlot,
} from './product-create-header';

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
  const masters = useCatalogueMasters();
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
  const keyboardOpen = useMobileKeyboardOpen(!onClose);
  const submit = useProductCreateSubmit({
    draft,
    setDraft,
    resolvedFields,
    onCreated,
    onSavedSimilar,
  });
  const fieldsLocked = submit.isSubmitting || Boolean(submit.createdProductId);
  const presetHandlers = buildPresetCallbacks(setDraft);
  const onSaveSimilar = () => void submit.submitProduct(true);

  return (
    <div
      className={`${onClose ? 'w-full' : 'max-w-6xl'} space-y-3 ${!onClose && !keyboardOpen ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-4' : ''}`}
    >
      <ProductCreateHeaderAlerts
        onClose={onClose}
        isDuplicate={Boolean(initialDraft || duplicateFromId)}
        mastersError={masters.mastersError}
        error={submit.error}
        statusNotice={submit.statusNotice}
        uploadProgress={submit.uploadProgress}
        onRetryMasters={() => void masters.reloadMasters()}
        onClearError={() => submit.setError(null)}
        onClearNotice={() => submit.setStatusNotice(null)}
      />

      <form
        id="product-create-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit.submitProduct(false);
        }}
        onPaste={(e) => submit.handleFormPaste(e, fieldsLocked)}
        onChangeCapture={submit.markDirty}
        className="space-y-4"
      >
        <ProductCoreFields
          name={draft.name}
          onNameChange={updateName}
          slug={draft.slug}
          onSlugChange={updateSlug}
          brandId={draft.brandId}
          onBrandChange={(v) => setField('brandId', v)}
          brands={masters.brands}
          onBrandCreated={masters.addBrand}
          categories={masters.categories}
          selectedCategoryIds={draft.selectedCategoryIds}
          onCategoryToggle={toggleCategory}
          {...presetHandlers}
          onCategoryCreated={masters.addCategory}
          templates={masters.templates}
          templateId={draft.templateId}
          onTemplateIdChange={(v) => setField('templateId', v)}
          unit={draft.unit}
          unitId={draft.unitId}
          model={draft.model}
          modelId={draft.modelId}
          onModelChange={(m, mid) => {
            setField('model', m);
            setField('modelId', mid);
          }}
          productRole={draft.productRole}
          onProductRoleChange={(v) => setField('productRole', v)}
          mpn={draft.mpn}
          onMpnChange={(v) => setField('mpn', v)}
          barcode={draft.barcode}
          onBarcodeChange={(v) => setField('barcode', v)}
          gtin={draft.gtin}
          onGtinChange={(v) => setField('gtin', v)}
          compatibleModelIds={draft.compatibleModelIds}
          onCompatibleToggle={toggleCompatibleModel}
          units={masters.units}
          models={masters.models}
          onMasterReload={masters.reloadMasters}
          specifications={draft.specifications}
          onSpecificationsChange={(v) => setField('specifications', v)}
          onFieldsLoaded={setResolvedFields}
          description={draft.description}
          onDescriptionChange={(v) => setField('description', v)}
          pricing={draft.pricing}
          onPricingChange={(v) => setField('pricing', v)}
          status={submit.status}
          onStatusChange={submit.setStatus}
          imagesCount={submit.stagedImages.length}
          imagesSlot={
            <ProductCreateImagesSlot
              stagedImages={submit.stagedImages}
              onAddImages={submit.handleAddImages}
              onRemoveImage={submit.handleRemoveImage}
              setStagedImages={submit.setStagedImages}
              disabled={submit.isSubmitting}
            />
          }
          disabled={fieldsLocked}
        />

        <CreateActionsBar
          onClose={onClose}
          onCreated={onCreated}
          onSaveAndAddSimilar={onSaveSimilar}
          createdProductId={submit.createdProductId}
          isSubmitting={submit.isSubmitting}
          uploadProgress={submit.uploadProgress}
          keyboardOpen={keyboardOpen}
        />
      </form>

      <ProductCreateMobileBar
        visible={!onClose}
        onCreated={onCreated}
        onSaveAndAddSimilar={onSaveSimilar}
        createdProductId={submit.createdProductId}
        isSubmitting={submit.isSubmitting}
        uploadProgress={submit.uploadProgress}
      />
    </div>
  );
}
