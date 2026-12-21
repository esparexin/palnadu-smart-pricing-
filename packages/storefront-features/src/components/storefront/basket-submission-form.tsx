'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  parseCustomerAddressDraft,
  type CustomerAddress,
  type CustomerAddressDraft,
  type GuestProfileDto,
} from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import type { BasketItem } from '../../context/basket-context';
import { calculateBasketItemCount } from '../../context/basket-helpers';
import { BasketAddressSection } from './basket-address-section';
import { BasketContactFields } from './basket-contact-fields';
import {
  BASKET_FIELD_IDS,
  BASKET_VALIDATORS,
  BasketConsentFields,
  BasketContactSectionHeader,
  BasketOrderSummary,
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
  const {
    customerName,
    setCustomerName,
    customerEmail,
    setCustomerEmail,
    customerPhone,
    setCustomerPhone,
    customerAddress,
    setCustomerAddress,
    customerNotes,
    setCustomerNotes,
    termsAccepted,
    setTermsAccepted,
    marketingOptIn,
    setMarketingOptIn,
  } = useBasketDraft(items, initialProfile);

  const [editingContact, setEditingContact] = useState(() => !customerName.trim());
  const [addressErrors, setAddressErrors] = useState<
    Partial<Record<keyof CustomerAddressDraft, string>>
  >({});
  const [addressForceOpen, setAddressForceOpen] = useState(false);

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
    const parsedAddr = parseCustomerAddressDraft(customerAddress);
    setAddressErrors(parsedAddr.fieldErrors);
    const hasAddressError = Object.keys(parsedAddr.fieldErrors).length > 0;
    if (hasAddressError) setAddressForceOpen(true);
    if (!validation.validateForm(values) || hasAddressError) return;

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
      customerAddress: parsedAddr.address,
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

      <BasketOrderSummary items={items} totalQty={totalQty} />

      {error && <InlineAlert tone="error" message={error} />}

      <BasketContactSectionHeader
        editingContact={editingContact}
        hasSavedSummary={hasSavedSummary}
        contactSummary={contactSummary}
        onEdit={() => setEditingContact(true)}
        onDone={() => setEditingContact(false)}
      />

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

      <BasketAddressSection
        value={customerAddress}
        errors={addressErrors}
        disabled={isSubmitting}
        forceOpen={addressForceOpen}
        onChange={(next) => {
          setCustomerAddress(next);
          if (Object.keys(addressErrors).length > 0) {
            setAddressErrors(parseCustomerAddressDraft(next).fieldErrors);
          }
        }}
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
