'use client';

import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import React from 'react';
import {
  formatInrFromPaise,
  type ResolvedProductFieldDto,
  type VariantResponse,
} from '@palnadu/contracts';
import { useProductVariantsActions } from './use-product-variants';
import { formatVariantOptions, VariantEditorFields } from './variant-editor-fields';

export interface ProductVariantsSectionProps {
  productId: string;
  variants: VariantResponse[];
  variantOptionFields?: readonly ResolvedProductFieldDto[];
  onRefresh: () => void;
}

export function ProductVariantsSection({
  productId,
  variants,
  variantOptionFields = [],
  onRefresh,
}: ProductVariantsSectionProps) {
  const {
    isAdding,
    setIsAdding,
    sku,
    setSku,
    model,
    setModel,
    mpn,
    setMpn,
    barcode,
    setBarcode,
    gtin,
    setGtin,
    options,
    setOptions,
    isSubmitting,
    markDirty,
    error,
    setError,
    pendingDeleteId,
    setPendingDeleteId,
    handleCreate,
    handleDelete,
  } = useProductVariantsActions(productId, onRefresh);

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="font-semibold text-base text-slate-900">Product Variants</h2>
          <p className="text-xs text-slate-500">Define SKU models and variant attribute options.</p>
        </div>
        {!isAdding && (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="touch-target rounded-lg border border-emerald-600 bg-white px-3 py-1.5 font-semibold text-xs text-emerald-700 hover:bg-emerald-50"
          >
            + Add Variant
          </button>
        )}
      </div>

      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}

      {isAdding && (
        <form
          onChangeCapture={markDirty}
          onSubmit={handleCreate}
          className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
        >
          <VariantEditorFields
            idPrefix="edit-var"
            sku={sku}
            onSkuChange={setSku}
            model={model}
            onModelChange={setModel}
            mpn={mpn}
            onMpnChange={setMpn}
            barcode={barcode}
            onBarcodeChange={setBarcode}
            gtin={gtin}
            onGtinChange={setGtin}
            options={options}
            onOptionsChange={setOptions}
            variantOptionFields={variantOptionFields}
            disabled={isSubmitting}
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-11 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Variant'}
            </button>
          </div>
        </form>
      )}

      {variants.length === 0 && !isAdding ? (
        <p className="text-xs italic text-ink-muted">No variants created for this product yet.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {variants.map((v) => {
            const optsText = formatVariantOptions(v.options);
            return (
              <div key={v.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                <div className="min-w-0 flex-1 break-words">
                  <span className="font-semibold text-slate-800">{v.sku || 'No SKU'}</span>
                  {v.model && <span className="ml-2 font-mono text-slate-500">({v.model})</span>}
                  {optsText && <span className="ml-2 text-slate-600">· {optsText}</span>}
                  {v.offerPricePaise && (
                    <span className="ml-2 font-mono font-semibold text-emerald-700">
                      {formatInrFromPaise(v.offerPricePaise)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setPendingDeleteId(v.id)}
                  className="touch-target shrink-0 px-2 py-1 font-medium text-red-600 hover:text-red-800"
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      )}
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteId)}
        title="Delete Variant"
        message="Are you sure you want to delete this variant?"
        confirmLabel="Delete Variant"
        busy={isSubmitting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
