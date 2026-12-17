'use client';

import React, { useState } from 'react';
import type { ProductVariantInput, ResolvedProductFieldDto } from '@palnadu/contracts';
import { formatVariantOptions, VariantEditorFields } from './variant-editor-fields';

export function StagedVariantsSection({
  variants,
  variantOptionFields = [],
  disabled = false,
  onChange,
}: {
  variants: readonly ProductVariantInput[];
  variantOptionFields?: readonly ResolvedProductFieldDto[];
  disabled?: boolean;
  onChange: (next: ProductVariantInput[]) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [sku, setSku] = useState('');
  const [model, setModel] = useState('');
  const [options, setOptions] = useState<Record<string, unknown>>({});

  const addVariant = () => {
    const cleanSku = sku.trim();
    const cleanModel = model.trim();
    const hasOpts = Object.keys(options).length > 0;
    if (!cleanSku && !cleanModel && !hasOpts) return;

    onChange([
      ...variants,
      {
        ...(cleanSku ? { sku: cleanSku } : {}),
        ...(cleanModel ? { model: cleanModel } : {}),
        options,
      },
    ]);
    setSku('');
    setModel('');
    setOptions({});
    setAdding(false);
  };

  return (
    <div className="space-y-3">
      {variants.length > 0 && (
        <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/50 px-3">
          {variants.map((v, idx) => {
            const optsText = formatVariantOptions(v.options);
            return (
              <div
                key={`${v.sku ?? 'var'}-${idx}`}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <div className="min-w-0 flex-1 break-words">
                  <span className="font-semibold text-slate-800">{v.sku || 'Variant'}</span>
                  {v.model && <span className="ml-2 font-mono text-slate-500">({v.model})</span>}
                  {optsText && <span className="ml-2 text-slate-600">· {optsText}</span>}
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onChange(variants.filter((_, i) => i !== idx))}
                  className="px-2 py-1 font-medium text-red-600 hover:text-red-800 disabled:opacity-40"
                >
                  Remove
                </button>
              </div>
            );
          })}
        </div>
      )}

      {adding ? (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <VariantEditorFields
            idPrefix="staged-var"
            sku={sku}
            onSkuChange={setSku}
            model={model}
            onModelChange={setModel}
            options={options}
            onOptionsChange={setOptions}
            variantOptionFields={variantOptionFields}
            disabled={disabled}
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => setAdding(false)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                disabled || (!sku.trim() && !model.trim() && Object.keys(options).length === 0)
              }
              onClick={addVariant}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Add Variant
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setAdding(true)}
          className="rounded-lg border border-emerald-600 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
        >
          + Add Variant
        </button>
      )}
    </div>
  );
}
