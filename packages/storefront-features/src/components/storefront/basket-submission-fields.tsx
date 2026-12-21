'use client';

import React from 'react';
import { FieldError } from '@palnadu/ui/form-field';

export type BasketValues = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNotes: string;
  termsAccepted: boolean;
};

export const BASKET_FIELD_IDS = {
  customerName: 'customerName',
  customerEmail: 'customerEmail',
  customerPhone: 'customerPhone',
  customerNotes: 'customerNotes',
  termsAccepted: 'terms-acceptance',
} as const;

export const BASKET_VALIDATORS = {
  customerName: (v: BasketValues) =>
    v.customerName.trim() ? null : 'Enter your name or company name.',
  customerEmail: (v: BasketValues) => {
    const email = v.customerEmail.trim();
    if (!email) return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? null : 'Enter a valid email address.';
  },
  customerPhone: (v: BasketValues) => {
    const phone = v.customerPhone.trim();
    if (!phone) return null;
    return phone.replace(/\D/g, '').length >= 10
      ? null
      : 'Phone number must have at least 10 digits.';
  },
  customerNotes: (v: BasketValues) =>
    v.customerNotes.trim().length <= 940 ? null : 'Notes must be 940 characters or fewer.',
  termsAccepted: (v: BasketValues) =>
    v.termsAccepted ? null : 'Please accept the Terms and Conditions to continue.',
};

export function BasketConsentFields({
  termsAccepted,
  termsError,
  marketingOptIn,
  onTermsChange,
  onMarketingChange,
}: {
  termsAccepted: boolean;
  termsError: string | null;
  marketingOptIn: boolean;
  onTermsChange: (checked: boolean) => void;
  onMarketingChange: (checked: boolean) => void;
}) {
  return (
    <div className="space-y-2.5 border-t border-slate-100 pt-3 text-xs">
      <div>
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            id="terms-acceptance"
            type="checkbox"
            checked={termsAccepted}
            aria-invalid={Boolean(termsError)}
            aria-describedby={termsError ? 'terms-acceptance-error' : undefined}
            onChange={(e) => onTermsChange(e.target.checked)}
            required
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="leading-snug text-slate-700">
            I agree to the{' '}
            <strong className="font-semibold text-slate-900">Terms and Conditions</strong> for this
            quote request.{' '}
            <span className="text-red-600" aria-hidden="true">
              *
            </span>
          </span>
        </label>
        <FieldError id="terms-acceptance-error" error={termsError} />
      </div>

      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          id="marketing-optin"
          type="checkbox"
          checked={marketingOptIn}
          onChange={(e) => onMarketingChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
        />
        <span className="leading-snug text-slate-600">
          Receive product updates and offers (optional)
        </span>
      </label>
    </div>
  );
}

export function BasketOrderSummary({
  items,
  totalQty,
}: {
  items: readonly {
    productId: string;
    variantId: string | null;
    productName: string;
    quantity: number;
    unit: string;
  }[];
  totalQty: number;
}) {
  return (
    <details className="border-b border-line pb-3 text-xs">
      <summary className="flex min-h-[36px] cursor-pointer items-center justify-between font-semibold text-ink select-none">
        <span>
          Order summary ({totalQty} {totalQty === 1 ? 'item' : 'items'}, {items.length}{' '}
          {items.length === 1 ? 'line' : 'lines'})
        </span>
        <span className="text-accent">Review</span>
      </summary>
      <ul className="mt-2 divide-y divide-line border-t border-line">
        {items.map((item) => (
          <li
            key={`${item.productId}-${item.variantId ?? 'base'}`}
            className="flex items-baseline justify-between gap-3 py-1.5"
          >
            <span className="min-w-0 truncate text-ink">{item.productName}</span>
            <span className="sq-tabular shrink-0 font-medium text-ink-muted">
              {item.quantity} {item.unit}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function BasketContactSectionHeader({
  editingContact,
  hasSavedSummary,
  contactSummary,
  onEdit,
  onDone,
}: {
  editingContact: boolean;
  hasSavedSummary: boolean;
  contactSummary: string;
  onEdit: () => void;
  onDone: () => void;
}) {
  if (!editingContact && hasSavedSummary) {
    return (
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold text-ink sm:text-sm">Contact Details</h2>
          <p className="mt-0.5 truncate text-xs text-ink-muted sm:text-sm">{contactSummary}</p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          aria-expanded={false}
          className="sq-press touch-target shrink-0 rounded-lg border border-line bg-surface-card px-3 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
        >
          Edit
        </button>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-bold text-ink sm:text-base">Contact Details</h2>
      {hasSavedSummary && (
        <button
          type="button"
          onClick={onDone}
          className="inline-flex min-h-[36px] items-center text-xs font-semibold text-accent hover:underline"
        >
          Done
        </button>
      )}
    </div>
  );
}
