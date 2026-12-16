import React from 'react';
import { slugify } from '@palnadu/contracts';

interface OwnerRegisterShopFieldsProps {
  shopName: string;
  onShopNameChange: (value: string) => void;
  shopSlug: string;
  onShopSlugChange: (value: string) => void;
  contactPhone: string;
  onContactPhoneChange: (value: string) => void;
  registeredAddress: string;
  onRegisteredAddressChange: (value: string) => void;
  submitting: boolean;
}

export function OwnerRegisterShopFields({
  shopName,
  onShopNameChange,
  shopSlug,
  onShopSlugChange,
  contactPhone,
  onContactPhoneChange,
  registeredAddress,
  onRegisteredAddressChange,
  submitting,
}: OwnerRegisterShopFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="shop-name" className="block text-sm font-medium text-slate-700">
            Shop / Business Name
          </label>
          <input
            id="shop-name"
            type="text"
            required
            value={shopName}
            onChange={(e) => onShopNameChange(e.target.value)}
            placeholder="Apex CCTV & Security"
            disabled={submitting}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="shop-slug" className="block text-sm font-medium text-slate-700">
            Storefront URL Slug
          </label>
          <input
            id="shop-slug"
            type="text"
            required
            value={shopSlug}
            onChange={(e) => onShopSlugChange(slugify(e.target.value))}
            placeholder="apex-cctv"
            disabled={submitting}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm shadow-sm focus:border-emerald-600 focus:outline-none"
          />
          {shopSlug && (
            <p className="mt-1 text-xs text-slate-500">
              Public URL: <span className="font-mono">/s/{shopSlug}</span>
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="shop-phone" className="block text-sm font-medium text-slate-700">
            Contact Phone (Optional)
          </label>
          <input
            id="shop-phone"
            type="tel"
            value={contactPhone}
            onChange={(e) => onContactPhoneChange(e.target.value)}
            disabled={submitting}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="shop-address" className="block text-sm font-medium text-slate-700">
            Business City / Address (Optional)
          </label>
          <input
            id="shop-address"
            type="text"
            value={registeredAddress}
            onChange={(e) => onRegisteredAddressChange(e.target.value)}
            disabled={submitting}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>
      </div>
    </>
  );
}
