'use client';

import React from 'react';
import type { ResolvedProductFieldDto } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { VariantOptionInputs } from './variant-option-fields';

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

      <VariantOptionInputs
        idPrefix={idPrefix}
        options={options}
        variantOptionFields={variantOptionFields}
        disabled={disabled}
        onOptionsChange={onOptionsChange}
      />
    </div>
  );
}
