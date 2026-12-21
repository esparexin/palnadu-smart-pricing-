import { useState, useRef, useEffect } from 'react';
import {
  addressToDraft,
  type CustomerAddressDraft,
  type GuestProfileDto,
} from '@palnadu/contracts';
import { useNavigationDrafts } from '../../context/navigation';
import type { BasketItem } from '../../context/basket-context';

function resolveInitialField(
  draft: string | undefined,
  profile: string | null | undefined,
): string {
  return draft ?? profile ?? '';
}

export function useBasketDraft(items: BasketItem[], initialProfile?: GuestProfileDto | null) {
  const drafts = useNavigationDrafts();
  const [customerName, setCustomerName] = useState(() =>
    resolveInitialField(drafts.basket?.customerName, initialProfile?.customerName),
  );
  const [customerEmail, setCustomerEmail] = useState(() =>
    resolveInitialField(drafts.basket?.customerEmail, initialProfile?.customerEmail),
  );
  const [customerPhone, setCustomerPhone] = useState(() =>
    resolveInitialField(drafts.basket?.customerPhone, initialProfile?.customerPhone),
  );
  const [customerAddress, setCustomerAddress] = useState<CustomerAddressDraft>(
    () => drafts.basket?.customerAddress ?? addressToDraft(initialProfile?.customerAddress),
  );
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
      customerAddress,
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
    customerAddress,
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
    if (initialProfile.customerAddress) {
      setCustomerAddress(addressToDraft(initialProfile.customerAddress));
    }
  }, [initialProfile]);

  return {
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
  };
}
