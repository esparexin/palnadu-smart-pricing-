'use client';

import React, { useState } from 'react';
import { calculatePricing, PricingInputSchema, type PricingDiscountType } from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';

export interface PricingState {
  mrpRupees: string;
  offerPriceRupees: string;
  discountType: PricingDiscountType;
  discountValueInput: string;
}

export interface PricingFieldsProps {
  value: PricingState;
  onChange: (updated: PricingState) => void;
  disabled?: boolean;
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

function pricingPreview(value: PricingState) {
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

export function PricingFields({ value, onChange, disabled }: PricingFieldsProps) {
  const { netPriceRupees, savingsRupees, isOfferExceedingMrp, hasAnyPrice } = pricingPreview(value);
  const [showDiscount, setShowDiscount] = useState(value.discountType !== 'none');
  const discountVisible = showDiscount || value.discountType !== 'none';

  return (
    <div className="space-y-2.5">
      <div
        className={
          discountVisible
            ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4'
            : 'grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-4'
        }
      >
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
          <div className="flex items-end pb-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => setShowDiscount(true)}
              className="touch-target rounded-lg border border-dashed border-emerald-300 bg-emerald-50/40 px-3 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
            >
              + Add discount
            </button>
          </div>
        )}

        {discountVisible && (
          <>
            <FormField id="discount-type" label="Discount">
              {(controlProps) => (
                <select
                  {...controlProps}
                  disabled={disabled}
                  value={value.discountType}
                  onChange={(e) => {
                    const nextType = e.target.value as PricingDiscountType;
                    if (nextType === 'none') setShowDiscount(false);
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
