import { z } from 'zod';

export const CustomerAddressSchema = z
  .object({
    line1: z.string().trim().min(1, 'Address line 1 is required').max(200),
    line2: z.string().trim().max(200).nullable().optional(),
    city: z.string().trim().min(1, 'City is required').max(100),
    state: z.string().trim().min(1, 'State is required').max(100),
    postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
    country: z.string().trim().min(1).max(100).default('India'),
    landmark: z.string().trim().max(200).nullable().optional(),
  })
  .strict();

export type CustomerAddress = z.infer<typeof CustomerAddressSchema>;

export interface CustomerAddressDraft {
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  landmark: string;
}

export const EMPTY_CUSTOMER_ADDRESS_DRAFT: CustomerAddressDraft = {
  line1: '',
  line2: '',
  city: '',
  state: '',
  postalCode: '',
  country: 'India',
  landmark: '',
};

export function addressToDraft(address?: Partial<CustomerAddress> | null): CustomerAddressDraft {
  if (!address) return { ...EMPTY_CUSTOMER_ADDRESS_DRAFT };
  return {
    line1: address.line1 ?? '',
    line2: address.line2 ?? '',
    city: address.city ?? '',
    state: address.state ?? '',
    postalCode: address.postalCode ?? '',
    country: address.country ?? 'India',
    landmark: address.landmark ?? '',
  };
}

export function hasAnyAddressInput(draft: CustomerAddressDraft): boolean {
  return Boolean(
    draft.line1.trim() ||
    draft.line2.trim() ||
    draft.city.trim() ||
    draft.state.trim() ||
    draft.postalCode.trim() ||
    draft.landmark.trim(),
  );
}

/** Validates an optional address draft using CustomerAddressSchema when any field is filled. */
export function parseCustomerAddressDraft(draft: CustomerAddressDraft): {
  address: CustomerAddress | null;
  fieldErrors: Partial<Record<keyof CustomerAddressDraft, string>>;
} {
  if (!hasAnyAddressInput(draft)) {
    return { address: null, fieldErrors: {} };
  }
  const parsed = CustomerAddressSchema.safeParse({
    line1: draft.line1,
    line2: draft.line2.trim() || null,
    city: draft.city,
    state: draft.state,
    postalCode: draft.postalCode,
    country: draft.country.trim() || 'India',
    landmark: draft.landmark.trim() || null,
  });
  if (parsed.success) {
    return { address: parsed.data, fieldErrors: {} };
  }
  const fieldErrors: Partial<Record<keyof CustomerAddressDraft, string>> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0] as keyof CustomerAddressDraft | undefined;
    if (key && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return { address: null, fieldErrors };
}

/** Formats a structured quotation/project/installation-site address without empty fragments. */
export function formatCustomerAddress(
  address: Partial<CustomerAddress> | null | undefined,
): string {
  if (!address) return '';
  const lineParts = [address.line1?.trim(), address.line2?.trim()].filter(Boolean);
  const localityParts = [address.city?.trim(), address.state?.trim()].filter(Boolean);
  const postal = address.postalCode?.trim();
  const country = address.country?.trim();
  const landmark = address.landmark?.trim();

  const cityStatePin = [
    localityParts.join(', '),
    postal ? (localityParts.length > 0 ? `- ${postal}` : postal) : '',
  ]
    .filter(Boolean)
    .join(' ');

  const lines = [
    lineParts.join(', '),
    landmark ? `Landmark: ${landmark}` : '',
    [cityStatePin, country].filter(Boolean).join(', '),
  ].filter(Boolean);

  return lines.join('\n');
}
