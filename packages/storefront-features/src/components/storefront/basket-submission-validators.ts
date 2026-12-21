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
