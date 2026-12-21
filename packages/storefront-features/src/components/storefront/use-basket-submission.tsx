'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  parseCustomerAddressDraft,
  type CustomerAddress,
  type CustomerAddressDraft,
  type GuestProfileDto,
} from '@palnadu/contracts';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import type { BasketItem } from '../../context/basket-context';
import {
  BASKET_FIELD_IDS,
  BASKET_VALIDATORS,
  type BasketValues,
} from './basket-submission-validators';
import { useBasketDraft } from './use-basket-draft';

export function useBasketSubmissionState({
  items,
  initialProfile,
  onSubmit,
}: {
  items: BasketItem[];
  initialProfile?: GuestProfileDto | null;
  onSubmit: (data: {
    customerName: string;
    customerEmail?: string;
    customerPhone?: string;
    customerAddress?: CustomerAddress | null;
    customerNotes?: string;
  }) => Promise<void>;
}) {
  const draft = useBasketDraft(items, initialProfile);
  const [editingContact, setEditingContact] = useState(() => !draft.customerName.trim());
  const [addressErrors, setAddressErrors] = useState<
    Partial<Record<keyof CustomerAddressDraft, string>>
  >({});
  const [addressForceOpen, setAddressForceOpen] = useState(false);

  useEffect(() => {
    if (draft.customerName.trim() && initialProfile?.customerName) {
      setEditingContact((prev) =>
        prev && draft.customerName === initialProfile.customerName ? false : prev,
      );
    }
  }, [initialProfile?.customerName, draft.customerName]);

  const validators = useMemo(() => BASKET_VALIDATORS, []);
  const validation = useFormValidation<BasketValues, keyof BasketValues>({
    validators,
    fieldIds: BASKET_FIELD_IDS,
  });

  const values: BasketValues = {
    customerName: draft.customerName,
    customerEmail: draft.customerEmail,
    customerPhone: draft.customerPhone,
    customerNotes: draft.customerNotes,
    termsAccepted: draft.termsAccepted,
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
    const parsedAddr = parseCustomerAddressDraft(draft.customerAddress);
    setAddressErrors(parsedAddr.fieldErrors);
    const hasAddressError = Object.keys(parsedAddr.fieldErrors).length > 0;
    if (hasAddressError) setAddressForceOpen(true);
    if (!validation.validateForm(values) || hasAddressError) return;

    const notes = draft.customerNotes.trim();
    const consentPrefix = `[Consent: Terms Accepted${draft.marketingOptIn ? '; Marketing Opt-in' : ''}]`;
    await onSubmit({
      customerName: draft.customerName.trim(),
      customerEmail: draft.customerEmail.trim() || undefined,
      customerPhone: draft.customerPhone.trim() || undefined,
      customerAddress: parsedAddr.address,
      customerNotes: notes ? `${consentPrefix}\n${notes}` : consentPrefix,
    });
  };

  return {
    ...draft,
    values,
    editingContact,
    setEditingContact,
    addressErrors,
    setAddressErrors,
    addressForceOpen,
    hasSavedSummary,
    validation,
    handleSubmit,
  };
}
