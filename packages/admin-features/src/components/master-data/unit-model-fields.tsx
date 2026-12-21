'use client';

import React from 'react';
import type { BrandResponse } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

export function UnitAndModelFields({
  kind,
  name,
  symbolOrCode,
  brandId,
  mpn = '',
  barcode = '',
  gtin = '',
  brands,
  saving,
  onNameChange,
  onSymbolChange,
  onBrandChange,
  onMpnChange,
  onBarcodeChange,
  onGtinChange,
  onBlur,
  getError,
}: {
  kind: 'units' | 'models';
  name: string;
  symbolOrCode: string;
  brandId: string;
  mpn?: string;
  barcode?: string;
  gtin?: string;
  brands: readonly BrandResponse[];
  saving: boolean;
  onNameChange: (next: string) => void;
  onSymbolChange: (next: string) => void;
  onBrandChange: (next: string) => void;
  onMpnChange?: (next: string) => void;
  onBarcodeChange?: (next: string) => void;
  onGtinChange?: (next: string) => void;
  onBlur: (field: 'name' | 'symbolOrCode') => void;
  getError: (field: 'name' | 'symbolOrCode') => string | null;
}) {
  return (
    <>
      <FormField id="master-name" label="Name" required error={getError('name')}>
        {(controlProps) => (
          <input
            {...controlProps}
            autoFocus
            type="text"
            required
            disabled={saving}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            onBlur={() => onBlur('name')}
            placeholder={kind === 'units' ? 'e.g. Piece' : 'e.g. Hikvision 4MP Dome'}
            className={fieldInputClass(Boolean(getError('name')))}
          />
        )}
      </FormField>

      {kind === 'units' ? (
        <FormField id="master-symbol-code" label="Symbol" required error={getError('symbolOrCode')}>
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              required
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={saving}
              value={symbolOrCode}
              onChange={(e) => onSymbolChange(e.target.value)}
              onBlur={() => onBlur('symbolOrCode')}
              placeholder="pc, box, m"
              className={fieldInputClass(Boolean(getError('symbolOrCode')))}
            />
          )}
        </FormField>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="master-model-brand" label="Brand (optional)">
              {(controlProps) => (
                <select
                  {...controlProps}
                  disabled={saving}
                  value={brandId}
                  onChange={(e) => onBrandChange(e.target.value)}
                  className={fieldInputClass(false)}
                >
                  <option value="">Any brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField id="master-symbol-code" label="Model Code (optional)">
              {(controlProps) => (
                <input
                  {...controlProps}
                  type="text"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  disabled={saving}
                  value={symbolOrCode}
                  onChange={(e) => onSymbolChange(e.target.value)}
                  placeholder="e.g. DS-2CD2143"
                  className={fieldInputClass(false)}
                />
              )}
            </FormField>
          </div>
          {onMpnChange && onBarcodeChange && onGtinChange && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField id="master-model-mpn" label="MPN">
                {(p) => (
                  <input
                    {...p}
                    type="text"
                    disabled={saving}
                    value={mpn}
                    onChange={(e) => onMpnChange(e.target.value)}
                    className={fieldInputClass(false)}
                  />
                )}
              </FormField>
              <FormField id="master-model-barcode" label="Barcode">
                {(p) => (
                  <input
                    {...p}
                    type="text"
                    disabled={saving}
                    value={barcode}
                    onChange={(e) => onBarcodeChange(e.target.value)}
                    className={fieldInputClass(false)}
                  />
                )}
              </FormField>
              <FormField id="master-model-gtin" label="GTIN">
                {(p) => (
                  <input
                    {...p}
                    type="text"
                    inputMode="numeric"
                    disabled={saving}
                    value={gtin}
                    onChange={(e) => onGtinChange(e.target.value)}
                    className={fieldInputClass(false)}
                  />
                )}
              </FormField>
            </div>
          )}
        </div>
      )}
    </>
  );
}
