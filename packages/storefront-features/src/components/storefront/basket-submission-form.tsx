'use client';

import React from 'react';
import {
  parseCustomerAddressDraft,
  type CustomerAddress,
  type GuestProfileDto,
} from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import type { BasketItem } from '../../context/basket-context';
import { calculateBasketItemCount } from '../../context/basket-helpers';
import { BasketAddressSection } from './basket-address-section';
import { BasketContactFields } from './basket-contact-fields';
import {
  BasketConsentFields,
  BasketContactSectionHeader,
  BasketOrderSummary,
} from './basket-submission-fields';
import { useBasketSubmissionState } from './use-basket-submission';

export interface BasketSubmissionFormProps {
  items: BasketItem[];
  initialProfile?: GuestProfileDto | null;
  onSubmit: (data: {
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    customerAddress?: CustomerAddress | null;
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
  const s = useBasketSubmissionState({ items, initialProfile, onSubmit });
  const totalQty = calculateBasketItemCount(items);
  const contactSummary = [s.customerName.trim(), s.customerEmail.trim(), s.customerPhone.trim()]
    .filter(Boolean)
    .join(' · ');

  return (
    <form
      id="quote-submission-form"
      aria-busy={isSubmitting}
      noValidate
      onSubmit={s.handleSubmit}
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

      <BasketOrderSummary items={items} totalQty={totalQty} />
      {error && <InlineAlert tone="error" message={error} />}

      <BasketContactSectionHeader
        editingContact={s.editingContact}
        hasSavedSummary={s.hasSavedSummary}
        contactSummary={contactSummary}
        onEdit={() => s.setEditingContact(true)}
        onDone={() => s.setEditingContact(false)}
      />

      <BasketContactFields
        values={s.values}
        isSubmitting={isSubmitting}
        showContactInputs={s.editingContact || !s.hasSavedSummary}
        getError={s.validation.getError}
        onFieldChange={s.validation.onFieldChange}
        onFieldBlur={s.validation.onFieldBlur}
        onNameChange={s.setCustomerName}
        onEmailChange={s.setCustomerEmail}
        onPhoneChange={s.setCustomerPhone}
        onNotesChange={s.setCustomerNotes}
      />

      <BasketAddressSection
        value={s.customerAddress}
        errors={s.addressErrors}
        disabled={isSubmitting}
        forceOpen={s.addressForceOpen}
        onChange={(next) => {
          s.setCustomerAddress(next);
          if (Object.keys(s.addressErrors).length > 0) {
            s.setAddressErrors(parseCustomerAddressDraft(next).fieldErrors);
          }
        }}
      />

      <BasketConsentFields
        termsAccepted={s.termsAccepted}
        termsError={s.validation.getError('termsAccepted')}
        marketingOptIn={s.marketingOptIn}
        onTermsChange={(checked) => {
          s.setTermsAccepted(checked);
          s.validation.onFieldChange('termsAccepted', { ...s.values, termsAccepted: checked });
        }}
        onMarketingChange={s.setMarketingOptIn}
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
