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
