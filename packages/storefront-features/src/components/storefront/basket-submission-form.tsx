'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { GuestProfileDto } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import type { BasketItem } from '../../context/basket-context';
import { calculateBasketItemCount } from '../../context/basket-helpers';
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
  onBack?: () => void;
  isSubmitting: boolean;
  error: string | null;
}

export function BasketSubmissionForm({
  items,
  initialProfile,
  onSubmit,
  onBack,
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

  const [editingContact, setEditingContact] = useState(() => !customerName.trim());

  useEffect(() => {
    if (customerName.trim() && initialProfile?.customerName) {
      setEditingContact((prev) =>
        prev && customerName === initialProfile.customerName ? false : prev,
      );
    }
  }, [initialProfile?.customerName, customerName]);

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

  const hasSavedSummary = Boolean(
    !BASKET_VALIDATORS.customerName(values) &&
    !BASKET_VALIDATORS.customerEmail(values) &&
    !BASKET_VALIDATORS.customerPhone(values),
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const contactInvalid = Boolean(
      BASKET_VALIDATORS.customerName(values) ||
      BASKET_VALIDATORS.customerEmail(values) ||
      BASKET_VALIDATORS.customerPhone(values),
    );
    if (contactInvalid) setEditingContact(true);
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

  const totalQty = calculateBasketItemCount(items);
  const contactSummary = [customerName.trim(), customerEmail.trim(), customerPhone.trim()]
    .filter(Boolean)
    .join(' · ');

  return (
    <form
      id="quote-submission-form"
      aria-busy={isSubmitting}
      noValidate
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line pb-2.5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={isSubmitting}
            className="sq-press inline-flex min-h-[44px] items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-accent hover:underline sm:text-sm"
          >
            <span aria-hidden="true">&larr;</span> Back to Cart
          </button>
        )}
        <span className="text-xs font-medium text-ink-muted">
          Step 2 of 2 · Confirm &amp; Submit
        </span>
      </div>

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

      {error && <InlineAlert tone="error" message={error} />}

      {!editingContact && hasSavedSummary ? (
        <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-ink sm:text-sm">Contact Details</h2>
            <p className="mt-0.5 truncate text-xs text-ink-muted sm:text-sm">{contactSummary}</p>
          </div>
          <button
            type="button"
            onClick={() => setEditingContact(true)}
            aria-expanded={false}
            className="sq-press touch-target shrink-0 rounded-lg border border-line bg-surface-card px-3 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
          >
            Edit
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-ink sm:text-base">Contact Details</h2>
          {hasSavedSummary && (
            <button
              type="button"
              onClick={() => setEditingContact(false)}
              className="inline-flex min-h-[36px] items-center text-xs font-semibold text-accent hover:underline"
            >
              Done
            </button>
          )}
        </div>
      )}

      <BasketContactFields
        values={values}
        isSubmitting={isSubmitting}
        showContactInputs={editingContact || !hasSavedSummary}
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
        className="sq-press inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:bg-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
      >
        {isSubmitting ? 'Sending...' : 'Submit Quote Request'}
      </button>
    </form>
  );
}
