import { isReservedShopSlug, LEGAL_DOCUMENT_VERSIONS, validateNewPin } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';

export type RegisterValues = {
  name: string;
  email: string;
  pin: string;
  shopName: string;
  shopSlug: string;
  acceptTerms: boolean;
};

export const OWNER_REGISTER_FIELD_IDS = {
  name: 'owner-name',
  email: 'owner-email',
  pin: 'owner-pin',
  shopName: 'shop-name',
  shopSlug: 'shop-slug',
  acceptTerms: 'owner-accept-terms',
} as const;

export const OWNER_REGISTER_VALIDATORS = {
  name: (v: RegisterValues) =>
    v.name.trim().length >= 2 ? null : 'Your full name must be at least 2 characters.',
  email: (v: RegisterValues) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim()) ? null : 'Valid business email is required.',
  pin: (v: RegisterValues) => validateNewPin(v.pin),
  shopName: (v: RegisterValues) =>
    v.shopName.trim().length >= 2 ? null : 'Shop name must be at least 2 characters.',
  shopSlug: (v: RegisterValues) => {
    const clean = v.shopSlug.trim().toLowerCase();
    if (clean.length < 2) return 'Storefront URL slug must be at least 2 characters.';
    return isReservedShopSlug(clean)
      ? 'That storefront URL slug is reserved. Please choose another.'
      : null;
  },
  acceptTerms: (v: RegisterValues) =>
    v.acceptTerms ? null : 'You must accept the Terms & Conditions and Privacy Policy.',
};

export async function submitOwnerRegistration(
  values: RegisterValues,
  contactPhone: string,
  registeredAddress: string,
) {
  return apiClient.registerOwner({
    name: values.name.trim(),
    email: values.email.trim().toLowerCase(),
    pin: values.pin,
    shopName: values.shopName.trim(),
    shopSlug: values.shopSlug.trim().toLowerCase(),
    contactPhone: contactPhone.trim() || undefined,
    registeredAddress: registeredAddress.trim() || undefined,
    acceptTerms: true,
    termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
    privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
  });
}
