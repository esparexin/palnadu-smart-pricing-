'use client';

import React, { useRef } from 'react';
import type { ResolvedProductFieldDto } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { createSelectAutoAdvanceProps } from '../../lib/form-auto-advance';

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
  mpn = '',
  onMpnChange,
  barcode = '',
  onBarcodeChange,
  gtin = '',
  onGtinChange,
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
  mpn?: string;
  onMpnChange?: (val: string) => void;
  barcode?: string;
  onBarcodeChange?: (val: string) => void;
  gtin?: string;
  onGtinChange?: (val: string) => void;
  options: Record<string, unknown>;
  onOptionsChange: (next: Record<string, unknown>) => void;
  variantOptionFields?: readonly ResolvedProductFieldDto[];
  disabled?: boolean;
}) {
  const arrowNavRef = useRef(false);
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
      {onMpnChange && (
        <FormField id={`${idPrefix}-mpn`} label="MPN (optional)">
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={mpn}
              onChange={(e) => onMpnChange(e.target.value)}
              placeholder="Part No."
              className={fieldInputClass(false, 'emerald', 'bg-white')}
            />
          )}
        </FormField>
      )}
      {onBarcodeChange && (
        <FormField id={`${idPrefix}-barcode`} label="Barcode (optional)">
          {(props) => (
            <input
              {...props}
              type="text"
              disabled={disabled}
              value={barcode}
              onChange={(e) => onBarcodeChange(e.target.value)}
              placeholder="Barcode"
              className={fieldInputClass(false, 'emerald', 'bg-white')}
            />
          )}
        </FormField>
      )}
      {onGtinChange && (
        <FormField id={`${idPrefix}-gtin`} label="GTIN (optional)">
          {(props) => (
            <input
              {...props}
              type="text"
              inputMode="numeric"
              disabled={disabled}
              value={gtin}
              onChange={(e) => onGtinChange(e.target.value)}
              placeholder="8/12/13/14 digits"
              className={fieldInputClass(false, 'emerald', 'bg-white')}
            />
          )}
        </FormField>
      )}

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
        const selectProps = createSelectAutoAdvanceProps(setVal, arrowNavRef);
        return (
          <FormField
            key={field.attributeId || field.slug}
            id={`${idPrefix}-opt-${field.slug}`}
            label={field.unitSymbol ? `${field.name} (${field.unitSymbol})` : field.name}
          >
            {(props) =>
              field.options.length > 0 ? (
                <select
                  {...props}
                  disabled={disabled}
                  value={strVal}
                  {...selectProps}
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
  );
}
