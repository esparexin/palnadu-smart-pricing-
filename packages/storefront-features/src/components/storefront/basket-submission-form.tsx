'use client';

import React, { useMemo } from 'react';
import type { GuestProfileDto } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import type { BasketItem } from '../../context/basket-context';
import { BasketContactFields } from './basket-contact-fields';
import {
  BASKET_FIELD_IDS,
  BASKET_VALIDATORS,
  BasketConsentFields,
  type BasketValues,
} from './basket-submission-fields';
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
  showMobileSubmit?: boolean;
}

export function BasketSubmissionForm({
  items,
  initialProfile,
  onSubmit,
  isSubmitting,
  error,
  showMobileSubmit = false,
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

  const validators = useMemo(() => BASKET_VALIDATORS, []);
  const validation = useFormValidation<BasketValues, keyof BasketValues>({
    validators,
    fieldIds: BASKET_FIELD_IDS,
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
      className="space-y-3.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <h2 className="text-base font-bold text-slate-900">Your Details</h2>
      {error && <InlineAlert tone="error" message={error} />}

      <BasketContactFields
        values={values}
        isSubmitting={isSubmitting}
        getError={validation.getError}
        onFieldChange={validation.onFieldChange}
        onFieldBlur={validation.onFieldBlur}
        onNameChange={setCustomerName}
        onEmailChange={setCustomerEmail}
        onPhoneChange={setCustomerPhone}
        onNotesChange={setCustomerNotes}
      />

      <BasketConsentFields
        termsAccepted={termsAccepted}
        termsError={validation.getError('termsAccepted')}
        marketingOptIn={marketingOptIn}
        onTermsChange={(checked) => {
          setTermsAccepted(checked);
          validation.onFieldChange('termsAccepted', { ...values, termsAccepted: checked });
        }}
        onMarketingChange={setMarketingOptIn}
      />

      <button
        type="submit"
        disabled={isSubmitting || items.length === 0}
        className={`${showMobileSubmit ? 'inline-flex' : 'hidden md:inline-flex'} min-h-[44px] w-full items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:bg-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus`}
      >
        {isSubmitting ? 'Sending...' : 'Request Quote'}
      </button>
    </form>
  );
}
