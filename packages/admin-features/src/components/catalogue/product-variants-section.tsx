'use client';

import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import React, { useRef, useState } from 'react';
import type { ResolvedProductFieldDto, VariantResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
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
  const [isAdding, setIsAdding] = useState(false);
  const [sku, setSku] = useState('');
  const [model, setModel] = useState('');
  const [options, setOptions] = useState<Record<string, unknown>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const { notify } = useNotification();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);
    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await apiClient.catalogue.createVariant(productId, {
        sku: sku.trim() || undefined,
        model: model.trim() || undefined,
        options,
      });
      setSku('');
      setModel('');
      setOptions({});
      setIsAdding(false);
      activity.markSaved();
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create variant');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDeleteId || submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await apiClient.catalogue.deleteVariant(productId, pendingDeleteId);
      setPendingDeleteId(null);
      onRefresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete variant';
      setError(message);
      notify({ type: 'error', message });
      setPendingDeleteId(null);
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-semibold text-base text-slate-900">Product Variants</h3>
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
          onChangeCapture={activity.markDirty}
          onSubmit={handleCreate}
          className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
        >
          <VariantEditorFields
            idPrefix="edit-var"
            sku={sku}
            onSkuChange={setSku}
            model={model}
            onModelChange={setModel}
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
              className="min-h-11 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Variant'}
            </button>
          </div>
        </form>
      )}

      {variants.length === 0 && !isAdding ? (
        <p className="text-xs italic text-slate-400">No variants created for this product yet.</p>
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
                      ₹{(v.offerPricePaise / 100).toFixed(2)}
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
