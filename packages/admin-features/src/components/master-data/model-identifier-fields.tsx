'use client';

import React from 'react';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

export function ModelIdentifierFields({
  mpn,
  barcode,
  gtin,
  saving,
  onMpnChange,
  onBarcodeChange,
  onGtinChange,
}: {
  mpn: string;
  barcode: string;
  gtin: string;
  saving: boolean;
  onMpnChange: (next: string) => void;
  onBarcodeChange: (next: string) => void;
  onGtinChange: (next: string) => void;
}) {
  return (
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
  );
}
