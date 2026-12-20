'use client';

import React, { useState } from 'react';
import { fieldInputClass, FormField } from './form-field';
import {
  PricingDiscountFields,
  pricingPreview,
  productPricing,
  type PricingState,
} from './pricing-fields-parts';

export { productPricing, type PricingState };

export interface PricingFieldsProps {
  value: PricingState;
  onChange: (updated: PricingState) => void;
  disabled?: boolean;
  rightSlot?: React.ReactNode;
}

export function PricingFields({ value, onChange, disabled, rightSlot }: PricingFieldsProps) {
  const { netPriceRupees, savingsRupees, isOfferExceedingMrp, hasAnyPrice } = pricingPreview(value);
  const [showDiscount, setShowDiscount] = useState(value.discountType !== 'none');
  const discountVisible = showDiscount || value.discountType !== 'none';

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <FormField id="price-mrp" label="MRP (₹)">
          {(controlProps) => (
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-slate-400">
                ₹
              </span>
              <input
                {...controlProps}
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                disabled={disabled}
                value={value.mrpRupees}
                onChange={(e) => onChange({ ...value, mrpRupees: e.target.value })}
                placeholder="Optional"
                className={fieldInputClass(false, 'emerald', 'pl-7')}
              />
            </div>
          )}
        </FormField>

        <FormField
          id="price-offer"
          label="Offer Price (₹)"
          error={isOfferExceedingMrp ? 'Offer price cannot exceed MRP.' : null}
        >
          {(controlProps) => (
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-slate-400">
                ₹
              </span>
              <input
                {...controlProps}
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                disabled={disabled}
                value={value.offerPriceRupees}
                onChange={(e) => onChange({ ...value, offerPriceRupees: e.target.value })}
                placeholder="Optional (quote-based)"
                className={fieldInputClass(isOfferExceedingMrp, 'emerald', 'pl-7')}
              />
            </div>
          )}
        </FormField>

        {!discountVisible && (
          <div className="flex items-end">
            <button
              type="button"
              disabled={disabled}
              onClick={() => setShowDiscount(true)}
              className="touch-target w-full rounded-lg border border-dashed border-emerald-300 bg-emerald-50/40 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
            >
              + Add discount
            </button>
          </div>
        )}

        {rightSlot}

        {discountVisible && (
          <PricingDiscountFields
            value={value}
            disabled={disabled}
            onChange={onChange}
            onHideDiscount={() => setShowDiscount(false)}
          />
        )}
      </div>

      {hasAnyPrice && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-emerald-50/70 px-3 py-2 text-xs">
          <span>
            <span className="text-emerald-800">Net Price:</span>{' '}
            <span className="font-mono font-bold text-emerald-950">₹{netPriceRupees}</span>
          </span>
          <span>
            <span className="text-emerald-800">Savings vs MRP:</span>{' '}
            <span className="font-mono font-semibold text-emerald-900">₹{savingsRupees}</span>
          </span>
        </div>
      )}
    </div>
  );
}
