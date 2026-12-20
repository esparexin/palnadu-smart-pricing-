'use client';

import React from 'react';
import { calculatePricing, PricingInputSchema, type PricingDiscountType } from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';

export interface PricingState {
  mrpRupees: string;
  offerPriceRupees: string;
  discountType: PricingDiscountType;
  discountValueInput: string;
}

function parseAmount(input: string) {
  return parseFloat(input) || 0;
}

export function productPricing(value: PricingState) {
  return {
    mrpPaise: Math.round(parseAmount(value.mrpRupees) * 100),
    offerPricePaise: Math.round(parseAmount(value.offerPriceRupees) * 100),
    discountType: value.discountType,
    discountValue:
      value.discountType === 'none' ? 0 : Math.round(parseAmount(value.discountValueInput) * 100),
  };
}

export function pricingPreview(value: PricingState) {
  const parsed = PricingInputSchema.safeParse({ ...productPricing(value), quantity: 1 });
  const result = parsed.success ? calculatePricing(parsed.data) : null;
  const mrp = parseAmount(value.mrpRupees);
  const offer = parseAmount(value.offerPriceRupees);
  const hasAnyPrice = mrp > 0 || offer > 0;
  const netPriceRupees = result ? (result.finalUnitPricePaise / 100).toFixed(2) : '—';
  const savingsRupees = result ? (result.savingsAgainstMrpPaise / 100).toFixed(2) : '—';
  const isOfferExceedingMrp = mrp > 0 && offer > mrp;
  return { netPriceRupees, savingsRupees, isOfferExceedingMrp, hasAnyPrice };
}

export function PricingDiscountFields({
  value,
  disabled,
  onChange,
  onHideDiscount,
}: {
  value: PricingState;
  disabled?: boolean;
  onChange: (updated: PricingState) => void;
  onHideDiscount: () => void;
}) {
  return (
    <>
      <FormField id="discount-type" label="Discount">
        {(controlProps) => (
          <select
            {...controlProps}
            disabled={disabled}
            value={value.discountType}
            onChange={(e) => {
              const nextType = e.target.value as PricingDiscountType;
              if (nextType === 'none') onHideDiscount();
              onChange({
                ...value,
                discountType: nextType,
                discountValueInput: nextType === 'none' ? '0' : value.discountValueInput,
              });
            }}
            className={fieldInputClass(false)}
          >
            <option value="none">No Discount</option>
            <option value="fixed">Fixed Amount (₹ per unit)</option>
            <option value="percentage">Percentage (% off)</option>
          </select>
        )}
      </FormField>

      {value.discountType !== 'none' && (
        <FormField
          id="discount-val"
          label={value.discountType === 'percentage' ? 'Discount (%)' : 'Discount Amount (₹)'}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="number"
              inputMode="decimal"
              min="0"
              max={value.discountType === 'percentage' ? '100' : undefined}
              step={value.discountType === 'percentage' ? '0.1' : '0.01'}
              disabled={disabled}
              value={value.discountValueInput}
              onChange={(e) => onChange({ ...value, discountValueInput: e.target.value })}
              placeholder={value.discountType === 'percentage' ? 'e.g. 10' : 'e.g. 200'}
              className={fieldInputClass(false)}
            />
          )}
        </FormField>
      )}
    </>
  );
}
