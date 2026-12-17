import React from 'react';
import { slugify } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

interface OwnerRegisterShopFieldsProps {
  shopName: string;
  onShopNameChange: (value: string) => void;
  onShopNameBlur?: () => void;
  shopNameError?: string | null;
  shopSlug: string;
  onShopSlugChange: (value: string) => void;
  onShopSlugBlur?: () => void;
  shopSlugError?: string | null;
  contactPhone: string;
  onContactPhoneChange: (value: string) => void;
  registeredAddress: string;
  onRegisteredAddressChange: (value: string) => void;
  submitting: boolean;
}

export function OwnerRegisterShopFields({
  shopName,
  onShopNameChange,
  onShopNameBlur,
  shopNameError,
  shopSlug,
  onShopSlugChange,
  onShopSlugBlur,
  shopSlugError,
  contactPhone,
  onContactPhoneChange,
  registeredAddress,
  onRegisteredAddressChange,
  submitting,
}: OwnerRegisterShopFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField id="shop-name" label="Shop / Business Name" required error={shopNameError}>
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              required
              value={shopName}
              onChange={(e) => onShopNameChange(e.target.value)}
              onBlur={onShopNameBlur}
              placeholder="Apex CCTV & Security"
              disabled={submitting}
              className={fieldInputClass(Boolean(shopNameError))}
            />
          )}
        </FormField>

        <FormField
          id="shop-slug"
          label="Storefront URL Slug"
          required
          error={shopSlugError}
          helperText={shopSlug ? `Public URL: /s/${shopSlug}` : undefined}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              required
              value={shopSlug}
              onChange={(e) => onShopSlugChange(slugify(e.target.value))}
              onBlur={onShopSlugBlur}
              placeholder="apex-cctv"
              disabled={submitting}
              className={fieldInputClass(Boolean(shopSlugError), 'emerald', 'font-mono')}
            />
          )}
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField id="shop-phone" label="Contact Phone (Optional)">
          {(controlProps) => (
            <input
              {...controlProps}
              type="tel"
              autoComplete="tel"
              value={contactPhone}
              onChange={(e) => onContactPhoneChange(e.target.value)}
              disabled={submitting}
              className={fieldInputClass(false)}
            />
          )}
        </FormField>

        <FormField id="shop-address" label="Business City / Address (Optional)">
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              autoComplete="street-address"
              value={registeredAddress}
              onChange={(e) => onRegisteredAddressChange(e.target.value)}
              disabled={submitting}
              className={fieldInputClass(false)}
            />
          )}
        </FormField>
      </div>
    </>
  );
}
