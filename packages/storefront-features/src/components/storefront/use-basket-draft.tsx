import { useState, useRef, useEffect } from 'react';
import { useNavigationDrafts } from '../../context/navigation';
import type { BasketItem } from '../../context/basket-context';
import type { GuestProfileDto } from '@palnadu/contracts';

export function useBasketDraft(items: BasketItem[], initialProfile?: GuestProfileDto | null) {
  const drafts = useNavigationDrafts();
  const [customerName, setCustomerName] = useState(drafts.basket?.customerName ?? '');
  const [customerEmail, setCustomerEmail] = useState(drafts.basket?.customerEmail ?? '');
  const [customerPhone, setCustomerPhone] = useState(drafts.basket?.customerPhone ?? '');
  const [customerNotes, setCustomerNotes] = useState(drafts.basket?.customerNotes ?? '');
  const [termsAccepted, setTermsAccepted] = useState(
    drafts.basket?.items === items && drafts.basket.termsAccepted,
  );
  const [marketingOptIn, setMarketingOptIn] = useState(
    drafts.basket?.items === items && drafts.basket.marketingOptIn,
  );
  const didPrefill = useRef(Boolean(drafts.basket));
  useEffect(() => {
    drafts.basket = {
      customerName,
      customerEmail,
      customerPhone,
      customerNotes,
      items,
      termsAccepted,
      marketingOptIn,
    };
  }, [
    drafts,
    customerName,
    customerEmail,
    customerPhone,
    customerNotes,
    items,
    marketingOptIn,
    termsAccepted,
  ]);

  useEffect(() => {
    if (!initialProfile || didPrefill.current) return;
    didPrefill.current = true;
    setCustomerName((prev) => prev || initialProfile.customerName || '');
    setCustomerEmail((prev) => prev || initialProfile.customerEmail || '');
    setCustomerPhone((prev) => prev || initialProfile.customerPhone || '');
  }, [initialProfile]);

  return {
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
  };
}
