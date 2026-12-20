'use client';

import React from 'react';
import Link from 'next/link';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import type { ProductFormDraft } from '../../lib/dynamic-specs';
import { focusFieldById } from '../../lib/form-auto-advance';
import type { StagedImage } from '../catalogue/new-product-images-section';
import { NewProductImagesSection } from '../catalogue/new-product-images-section';

export function buildPresetCallbacks(
  setDraft: React.Dispatch<React.SetStateAction<ProductFormDraft>>,
) {
  return {
    onQuickPreset: (categoryId: string, specDefaults: Record<string, unknown>) => {
      setDraft((prev) => ({
        ...prev,
        selectedCategoryIds: [categoryId],
        specifications: { ...specDefaults },
      }));
      focusFieldById('p-name');
    },
    onClearPreset: () =>
      setDraft((prev) => ({ ...prev, selectedCategoryIds: [], specifications: {} })),
    onUnitChange: (unit: string, unitId: string) => setDraft((p) => ({ ...p, unit, unitId })),
    onModelChange: (model: string, modelId: string) => setDraft((p) => ({ ...p, model, modelId })),
  };
}

export function ProductCreateImagesSlot({
  stagedImages,
  onAddImages,
  onRemoveImage,
  setStagedImages,
  disabled,
}: {
  stagedImages: StagedImage[];
  onAddImages: (files: File[]) => void;
  onRemoveImage: (id: string) => void;
  setStagedImages: React.Dispatch<React.SetStateAction<StagedImage[]>>;
  disabled: boolean;
}) {
  return (
    <NewProductImagesSection
      stagedImages={stagedImages}
      onAddImages={onAddImages}
      onRemoveImage={onRemoveImage}
      onSetPrimary={(id) =>
        setStagedImages((prev) => prev.map((img) => ({ ...img, isPrimary: img.id === id })))
      }
      disabled={disabled}
    />
  );
}

export function ProductCreateHeaderAlerts({
  onClose,
  isDuplicate,
  mastersError,
  error,
  statusNotice,
  uploadProgress,
  onRetryMasters,
  onClearError,
  onClearNotice,
}: {
  onClose?: () => void;
  isDuplicate: boolean;
  mastersError: string | null;
  error: string | null;
  statusNotice: string | null;
  uploadProgress: string | null;
  onRetryMasters: () => void;
  onClearError: () => void;
  onClearNotice: () => void;
}) {
  return (
    <>
      {!onClose && (
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-bold text-2xl text-slate-900 tracking-tight">
              {isDuplicate ? 'Duplicate Product' : 'Create Product'}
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
          action={{ label: 'Retry', onClick: onRetryMasters }}
        />
      )}
      {error && <InlineAlert tone="error" message={error} onDismiss={onClearError} />}
      {statusNotice && (
        <InlineAlert tone="success" message={statusNotice} onDismiss={onClearNotice} />
      )}
      {uploadProgress && <InlineAlert tone="info" message={uploadProgress} />}
    </>
  );
}
