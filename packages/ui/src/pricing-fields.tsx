'use client';

import React, { useState } from 'react';
import { calculatePricing, PricingInputSchema, type PricingDiscountType } from '@palnadu/contracts';
import { FieldError } from './form-field';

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

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="price-mrp" className="block font-medium text-slate-700 text-xs">
            MRP (₹)
          </label>
          <div className="relative mt-1">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 text-sm">
              ₹
            </span>
            <input
              id="price-mrp"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              disabled={disabled}
              value={value.mrpRupees}
              onChange={(e) => onChange({ ...value, mrpRupees: e.target.value })}
              placeholder="Optional"
              className="touch-target w-full rounded-md border border-slate-300 bg-white pl-7 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="price-offer" className="block font-medium text-slate-700 text-xs">
            Offer Price (₹)
          </label>
          <div className="relative mt-1">
            <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 text-sm">
              ₹
            </span>
            <input
              id="price-offer"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              disabled={disabled}
              value={value.offerPriceRupees}
              onChange={(e) => onChange({ ...value, offerPriceRupees: e.target.value })}
              placeholder="Optional (quote-based)"
              aria-invalid={isOfferExceedingMrp}
              aria-describedby={isOfferExceedingMrp ? 'price-offer-error' : undefined}
              className={`touch-target w-full rounded-md border bg-white pl-7 pr-3 py-2 text-sm focus:outline-none ${
                isOfferExceedingMrp
                  ? 'border-red-500 bg-red-50/40 focus:border-red-600'
                  : 'border-slate-300 focus:border-emerald-500'
              }`}
            />
          </div>
          <FieldError
            id="price-offer-error"
            error={isOfferExceedingMrp ? 'Offer price cannot exceed MRP.' : null}
          />
        </div>
      </div>

      {!showDiscount && value.discountType === 'none' ? (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowDiscount(true)}
          className="text-xs font-medium text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
        >
          + Add discount
        </button>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="discount-type" className="block font-medium text-slate-700 text-xs">
              Discount
            </label>
            <select
              id="discount-type"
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
              className="touch-target mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            >
              <option value="none">No Discount</option>
              <option value="fixed">Fixed Amount (₹ per unit)</option>
              <option value="percentage">Percentage (% off)</option>
            </select>
          </div>

          {value.discountType !== 'none' && (
            <div>
              <label htmlFor="discount-val" className="block font-medium text-slate-700 text-xs">
                {value.discountType === 'percentage' ? 'Discount (%)' : 'Discount Amount (₹)'}
              </label>
              <input
                id="discount-val"
                type="number"
                inputMode="decimal"
                min="0"
                max={value.discountType === 'percentage' ? '100' : undefined}
                step={value.discountType === 'percentage' ? '0.1' : '0.01'}
                disabled={disabled}
                value={value.discountValueInput}
                onChange={(e) => onChange({ ...value, discountValueInput: e.target.value })}
                placeholder={value.discountType === 'percentage' ? 'e.g. 10' : 'e.g. 200'}
                className="touch-target mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}
        </div>
      )}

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
