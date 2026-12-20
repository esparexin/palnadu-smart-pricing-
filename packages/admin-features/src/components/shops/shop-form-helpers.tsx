import { LEGAL_DOCUMENT_VERSIONS, type ShopWithMembership } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';

export interface ShopFormState {
  name: string;
  slug: string;
  contactEmail: string;
  contactPhone: string;
  gstin: string;
  websiteUrl: string;
  acceptTerms: boolean;
}

export function toInitialShopState(shop?: ShopWithMembership | null): ShopFormState {
  return {
    name: shop?.name ?? '',
    slug: shop?.slug ?? '',
    contactEmail: shop?.contactEmail ?? '',
    contactPhone: shop?.contactPhone ?? '',
    gstin: shop?.gstin ?? '',
    websiteUrl: shop?.websiteUrl ?? '',
    acceptTerms: Boolean(shop),
  };
}

function optionalField(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function submitShopMutation(
  shop: ShopWithMembership | null | undefined,
  form: ShopFormState,
  idempotencyKey: string,
) {
  const common = {
    name: form.name.trim(),
    contactEmail: optionalField(form.contactEmail),
    contactPhone: optionalField(form.contactPhone),
    gstin: optionalField(form.gstin),
    websiteUrl: optionalField(form.websiteUrl),
  };
  if (shop) {
    return apiClient.shops.update(shop.id, common);
  }
  return apiClient.shops.create({
    ...common,
    slug: form.slug.trim().toLowerCase(),
    acceptTerms: true,
    termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
    privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
    idempotencyKey,
  });
}
