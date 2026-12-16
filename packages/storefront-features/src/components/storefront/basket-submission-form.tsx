'use client';

import React, { useMemo } from 'react';
import type { GuestProfileDto } from '@palnadu/contracts';
import { FieldError, fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import type { BasketItem } from '../../context/basket-context';
import { useBasketDraft } from './use-basket-draft';

export interface BasketSubmissionFormProps {
  items: BasketItem[];
  initialProfile?: GuestProfileDto | null;
  onSubmit: (data: {
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    customerNotes?: string;
  }) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
}

type BasketValues = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNotes: string;
  termsAccepted: boolean;
};

const FIELD_IDS = {
  customerName: 'customerName',
  customerEmail: 'customerEmail',
  customerPhone: 'customerPhone',
  customerNotes: 'customerNotes',
  termsAccepted: 'terms-acceptance',
} as const;

export function BasketSubmissionForm({
  items,
  initialProfile,
  onSubmit,
  isSubmitting,
  error,
}: BasketSubmissionFormProps) {
  const {
    customerName,
    setCustomerName,
    customerEmail,
    setCustomerEmail,
    customerPhone,
    setCustomerPhone,
    customerNotes,
    setCustomerNotes,
    termsAccepted,
    setTermsAccepted,
    marketingOptIn,
    setMarketingOptIn,
  } = useBasketDraft(items, initialProfile);

  const validators = useMemo(
    () => ({
      customerName: (v: BasketValues) =>
        v.customerName.trim() ? null : 'Please provide your name or business name.',
      customerEmail: (v: BasketValues) => {
        const email = v.customerEmail.trim();
        if (!email) return null;
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          ? null
          : 'Please provide a valid email address.';
      },
      customerPhone: (v: BasketValues) => {
        const phone = v.customerPhone.trim();
        if (!phone) return null;
        return phone.replace(/\D/g, '').length >= 10
          ? null
          : 'Phone number must have at least 10 digits.';
      },
      customerNotes: (v: BasketValues) =>
        v.customerNotes.trim().length <= 940
          ? null
          : 'Project notes must be 940 characters or fewer.',
      termsAccepted: (v: BasketValues) =>
        v.termsAccepted
          ? null
          : 'Please accept the business Terms and Conditions to submit your quotation request.',
    }),
    [],
  );

  const validation = useFormValidation<BasketValues, keyof BasketValues>({
    validators,
    fieldIds: FIELD_IDS,
  });

  const values: BasketValues = {
    customerName,
    customerEmail,
    customerPhone,
    customerNotes,
    termsAccepted,
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.validateForm(values)) return;

    const name = customerName.trim();
    const email = customerEmail.trim();
    const phone = customerPhone.trim();
    const notes = customerNotes.trim();
    const consentPrefix = `[Consent: Terms Accepted${marketingOptIn ? '; Marketing Opt-in' : ''}]`;
    const fullNotes = notes ? `${consentPrefix}\n${notes}` : consentPrefix;

    await onSubmit({
      customerName: name,
      customerEmail: email || undefined,
      customerPhone: phone || undefined,
      customerNotes: fullNotes,
    });
  };

  return (
    <form
      id="quote-submission-form"
      aria-busy={isSubmitting}
      noValidate
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
    >
      <h2 className="text-base font-bold text-slate-900">Contact Details for Quote Delivery</h2>
      <p className="text-xs text-slate-500">
        Enter your details so we can respond to your request.
      </p>

      {error && <InlineAlert tone="error" message={error} />}

      <FormField
        id="customerName"
        label="Full Name / Organization"
        required
        error={validation.getError('customerName')}
      >
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            autoComplete="name"
            value={customerName}
            disabled={isSubmitting}
            onChange={(e) => {
              const next = e.target.value;
              setCustomerName(next);
              validation.onFieldChange('customerName', { ...values, customerName: next });
            }}
            onBlur={() => validation.onFieldBlur('customerName', values)}
            placeholder="e.g. Acme Industries Ltd / S. Sharma"
            required
            className={fieldInputClass(Boolean(validation.getError('customerName')), 'blue')}
          />
        )}
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="customerEmail"
          label="Email Address"
          error={validation.getError('customerEmail')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="email"
              autoComplete="email"
              spellCheck={false}
              autoCapitalize="none"
              value={customerEmail}
              disabled={isSubmitting}
              onChange={(e) => {
                const next = e.target.value;
                setCustomerEmail(next);
                validation.onFieldChange('customerEmail', { ...values, customerEmail: next });
              }}
              onBlur={() => validation.onFieldBlur('customerEmail', values)}
              placeholder="procurement@company.com"
              className={fieldInputClass(Boolean(validation.getError('customerEmail')), 'blue')}
            />
          )}
        </FormField>

        <FormField
          id="customerPhone"
          label="Phone / Mobile Number"
          error={validation.getError('customerPhone')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="tel"
              autoComplete="tel"
              value={customerPhone}
              disabled={isSubmitting}
              onChange={(e) => {
                const next = e.target.value;
                setCustomerPhone(next);
                validation.onFieldChange('customerPhone', { ...values, customerPhone: next });
              }}
              onBlur={() => validation.onFieldBlur('customerPhone', values)}
              placeholder="+91 98765 43210"
              className={fieldInputClass(Boolean(validation.getError('customerPhone')), 'blue')}
            />
          )}
        </FormField>
      </div>
      <p className="text-[11px] text-slate-500 italic">
        * Phone and email are optional. If provided, official estimates and volume discounts are
        delivered directly.
      </p>

      <FormField
        id="customerNotes"
        label="Project Notes / Delivery Location / Special Requirements (Optional)"
        error={validation.getError('customerNotes')}
      >
        {(controlProps) => (
          <textarea
            {...controlProps}
            rows={3}
            value={customerNotes}
            disabled={isSubmitting}
            onChange={(e) => {
              const next = e.target.value;
              setCustomerNotes(next);
              validation.onFieldChange('customerNotes', { ...values, customerNotes: next });
            }}
            onBlur={() => validation.onFieldBlur('customerNotes', values)}
            placeholder="State delivery destination, required certifications, GSTIN or procurement schedule..."
            maxLength={940}
            className={fieldInputClass(Boolean(validation.getError('customerNotes')), 'blue')}
          />
        )}
      </FormField>

      {/* Terms Acceptance & Optional Marketing Opt-In */}
      <div className="space-y-3 pt-3 border-t border-slate-100 text-xs">
        <div>
          <label className="flex items-start gap-2.5 cursor-pointer">
            <input
              id="terms-acceptance"
              type="checkbox"
              checked={termsAccepted}
              aria-invalid={Boolean(validation.getError('termsAccepted'))}
              aria-describedby={
                validation.getError('termsAccepted') ? 'terms-acceptance-error' : undefined
              }
              onChange={(e) => {
                const checked = e.target.checked;
                setTermsAccepted(checked);
                validation.onFieldChange('termsAccepted', { ...values, termsAccepted: checked });
              }}
              required
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span className="text-slate-700 leading-snug">
              I accept the business{' '}
              <strong className="font-semibold text-slate-900">Terms and Conditions</strong> for
              this quotation request. All displayed prices are indicative estimates subject to final
              commercial confirmation. <span className="text-red-500">*</span>
            </span>
          </label>
          <FieldError id="terms-acceptance-error" error={validation.getError('termsAccepted')} />
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            id="marketing-optin"
            type="checkbox"
            checked={marketingOptIn}
            onChange={(e) => setMarketingOptIn(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-slate-600 leading-snug">
            I opt in to receive commercial updates, product announcements, and promotional
            communications. (Optional)
          </span>
        </label>
      </div>

      <div className="pt-2 border-t border-slate-100">
        <button
          type="submit"
          disabled={isSubmitting || items.length === 0}
          className="hidden md:inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:bg-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {isSubmitting ? 'Submitting Quotation Request...' : 'Submit Quotation Request'}
        </button>
      </div>
    </form>
  );
}
