'use client';

import React from 'react';
import type { ResolvedProductFieldDto } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

export function formatVariantOptions(options: Record<string, unknown> | undefined): string {
  if (!options) return '';
  return Object.entries(options)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : String(v)}`)
    .join(' · ');
}

export function VariantEditorFields({
  idPrefix,
  sku,
  onSkuChange,
  model,
  onModelChange,
  options,
  onOptionsChange,
  variantOptionFields = [],
  disabled = false,
}: {
  idPrefix: string;
  sku: string;
  onSkuChange: (val: string) => void;
  model: string;
  onModelChange: (val: string) => void;
  options: Record<string, unknown>;
  onOptionsChange: (next: Record<string, unknown>) => void;
  variantOptionFields?: readonly ResolvedProductFieldDto[];
  disabled?: boolean;
}) {
  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <FormField id={`${idPrefix}-sku`} label="SKU (optional)">
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={sku}
              onChange={(e) => onSkuChange(e.target.value)}
              placeholder="e.g. CAM-4MP-28MM"
              className={fieldInputClass(false, 'emerald', 'bg-white')}
            />
          )}
        </FormField>
        <FormField id={`${idPrefix}-model`} label="Model Number (optional)">
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={model}
              onChange={(e) => onModelChange(e.target.value)}
              placeholder="e.g. DS-2CD2143G2-I"
              className={fieldInputClass(false, 'emerald', 'bg-white')}
            />
          )}
        </FormField>
      </div>

      {variantOptionFields.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {variantOptionFields.map((field) => {
            const rawVal = options[field.slug];
            const strVal =
              typeof rawVal === 'string' || typeof rawVal === 'number' ? String(rawVal) : '';
            const setVal = (next: string) => {
              const copy = { ...options };
              if (next) copy[field.slug] = next;
              else delete copy[field.slug];
              onOptionsChange(copy);
            };
            return (
              <FormField
                key={field.attributeId}
                id={`${idPrefix}-opt-${field.slug}`}
                label={field.unitSymbol ? `${field.name} (${field.unitSymbol})` : field.name}
              >
                {(props) =>
                  field.options.length > 0 ? (
                    <select
                      {...props}
                      disabled={disabled}
                      value={strVal}
                      onChange={(e) => setVal(e.target.value)}
                      className={fieldInputClass(false, 'emerald', 'bg-white')}
                    >
                      <option value="">Any / Default</option>
                      {field.options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      {...props}
                      type="text"
                      disabled={disabled}
                      value={strVal}
                      onChange={(e) => setVal(e.target.value)}
                      placeholder={`Variant ${field.name}`}
                      className={fieldInputClass(false, 'emerald', 'bg-white')}
                    />
                  )
                }
              </FormField>
            );
          })}
        </div>
      )}
    </div>
  );
}
