'use client';

import React from 'react';
import type { ResolvedProductFieldDto } from '@palnadu/contracts';
import type { useCatalogueMasters } from '../../hooks/use-catalogue-masters';
import type { useProductCreateSubmit } from '../../hooks/use-product-create-submit';
import type { useProductDraft } from '../../hooks/use-product-draft';
import { ProductCoreFields } from '../catalogue/product-core-fields';
import { CreateActionsBar } from './product-create-actions';
import { buildPresetCallbacks, ProductCreateImagesSlot } from './product-create-header';

export function ProductCreateForm({
  masters,
  draftHook,
  submit,
  fieldsLocked,
  keyboardOpen,
  onClose,
  onCreated,
  onSaveSimilar,
  onFieldsLoaded,
}: {
  masters: ReturnType<typeof useCatalogueMasters>;
  draftHook: ReturnType<typeof useProductDraft>;
  submit: ReturnType<typeof useProductCreateSubmit>;
  fieldsLocked: boolean;
  keyboardOpen: boolean;
  onClose?: () => void;
  onCreated?: (id: string) => void;
  onSaveSimilar: () => void;
  onFieldsLoaded: (fields: ResolvedProductFieldDto[]) => void;
}) {
  const {
    draft,
    setDraft,
    setField,
    updateName,
    updateSlug,
    toggleCategory,
    toggleCompatibleModel,
  } = draftHook;
  const presetHandlers = buildPresetCallbacks(setDraft);

  return (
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
        onUnitChange={(u, uid) => {
          setField('unit', u);
          setField('unitId', uid);
        }}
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
        onFieldsLoaded={onFieldsLoaded}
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
  );
}
