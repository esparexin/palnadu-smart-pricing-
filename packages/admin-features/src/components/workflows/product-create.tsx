'use client';

import React, { useState } from 'react';
import type { ResolvedProductFieldDto } from '@palnadu/contracts';
import { useMobileKeyboardOpen } from '@palnadu/ui/mobile-action-bar';
import { useCatalogueMasters } from '../../hooks/use-catalogue-masters';
import { useProductCreateSubmit } from '../../hooks/use-product-create-submit';
import { useProductDraft } from '../../hooks/use-product-draft';
import type { ProductFormDraft } from '../../lib/dynamic-specs';
import { ProductCreateMobileBar } from './product-create-actions';
import { ProductCreateForm } from './product-create-form';
import { ProductCreateHeaderAlerts } from './product-create-header';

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
  const draftHook = useProductDraft(initialDraft, duplicateFromId);
  const [resolvedFields, setResolvedFields] = useState<ResolvedProductFieldDto[]>([]);
  const keyboardOpen = useMobileKeyboardOpen(!onClose);
  const submit = useProductCreateSubmit({
    draft: draftHook.draft,
    setDraft: draftHook.setDraft,
    resolvedFields,
    onCreated,
    onSavedSimilar,
  });
  const fieldsLocked = submit.isSubmitting || Boolean(submit.createdProductId);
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

      <ProductCreateForm
        masters={masters}
        draftHook={draftHook}
        submit={submit}
        fieldsLocked={fieldsLocked}
        keyboardOpen={keyboardOpen}
        onClose={onClose}
        onCreated={onCreated}
        onSaveSimilar={onSaveSimilar}
        onFieldsLoaded={setResolvedFields}
      />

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
