'use client';

import React from 'react';
import type { ProductRole } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

export const PRODUCT_ROLE_LABELS: Readonly<Record<ProductRole, string>> = {
  main_product: 'Main Product',
  accessory: 'Accessory',
  component: 'Component',
  spare_part: 'Spare Part',
  consumable: 'Consumable',
};

const PRODUCT_ROLES = Object.keys(PRODUCT_ROLE_LABELS) as ProductRole[];

export function ProductIdentifiersFields({
  productRole,
  onProductRoleChange,
  mpn,
  onMpnChange,
  barcode,
  onBarcodeChange,
  gtin,
  onGtinChange,
  disabled,
}: {
  productRole: ProductRole;
  onProductRoleChange: (val: ProductRole) => void;
  mpn: string;
  onMpnChange: (val: string) => void;
  barcode: string;
  onBarcodeChange: (val: string) => void;
  gtin: string;
  onGtinChange: (val: string) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 xl:grid-cols-4">
      <FormField id="p-role" label="Product Role">
        {(controlProps) => (
          <select
            {...controlProps}
            disabled={disabled}
            value={productRole}
            onChange={(e) => onProductRoleChange(e.target.value as ProductRole)}
            className={fieldInputClass(false)}
          >
            {PRODUCT_ROLES.map((role) => (
              <option key={role} value={role}>
                {PRODUCT_ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        )}
      </FormField>

      <FormField id="p-mpn" label="MPN (optional)">
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            disabled={disabled}
            value={mpn}
            onChange={(e) => onMpnChange(e.target.value)}
            placeholder="Manufacturer Part No."
            className={fieldInputClass(false)}
          />
        )}
      </FormField>

      <FormField id="p-barcode" label="Barcode (optional)">
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            disabled={disabled}
            value={barcode}
            onChange={(e) => onBarcodeChange(e.target.value)}
            placeholder="UPC / EAN / Code128"
            className={fieldInputClass(false)}
          />
        )}
      </FormField>

      <FormField id="p-gtin" label="GTIN (8/12/13/14 digits)">
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            inputMode="numeric"
            disabled={disabled}
            value={gtin}
            onChange={(e) => onGtinChange(e.target.value)}
            placeholder="e.g. 00718037885919"
            className={fieldInputClass(false)}
          />
        )}
      </FormField>
    </div>
  );
}
