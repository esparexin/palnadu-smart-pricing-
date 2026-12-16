'use client';

import React from 'react';
import { isReservedShopSlug, LEGAL_DOCUMENT_VERSIONS, slugify } from '@palnadu/contracts';

export interface ShopFormState {
  name: string;
  slug: string;
  contactEmail: string;
  contactPhone: string;
  gstin: string;
  websiteUrl: string;
  acceptTerms: boolean;
}

export interface ShopFormFieldsProps {
  form: ShopFormState;
  isEditing: boolean;
  disabled: boolean;
  isManualSlug: boolean;
  onChange: (patch: Partial<ShopFormState>, manualSlug?: boolean) => void;
}

const inputCls =
  'touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none';

export function ShopFormFields({
  form,
  isEditing,
  disabled,
  isManualSlug,
  onChange,
}: ShopFormFieldsProps) {
  const reserved = !isEditing && form.slug.length > 0 && isReservedShopSlug(form.slug);

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="shop-name" className="block font-medium text-slate-700 text-xs">
          Shop Name *
        </label>
        <input
          id="shop-name"
          type="text"
          required
          minLength={2}
          maxLength={150}
          disabled={disabled}
          value={form.name}
          onChange={(e) => {
            const name = e.target.value;
            onChange(isManualSlug || isEditing ? { name } : { name, slug: slugify(name) });
          }}
          placeholder="e.g. Vijayawada Electricals"
          className={inputCls}
        />
      </div>

      {!isEditing && (
        <div>
          <label htmlFor="shop-slug" className="block font-medium text-slate-700 text-xs">
            Storefront URL Slug *
          </label>
          <input
            id="shop-slug"
            type="text"
            required
            maxLength={120}
            disabled={disabled}
            value={form.slug}
            onChange={(e) => onChange({ slug: slugify(e.target.value) }, true)}
            placeholder="e.g. vijayawada-electricals"
            className={`${inputCls} font-mono`}
          />
          {reserved && (
            <p className="mt-1 text-red-700 text-xs" role="alert">
              This slug is reserved. Choose a different identifier.
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="shop-email" className="block font-medium text-slate-700 text-xs">
            Contact Email
          </label>
          <input
            id="shop-email"
            type="email"
            autoComplete="email"
            disabled={disabled}
            value={form.contactEmail}
            onChange={(e) => onChange({ contactEmail: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label htmlFor="shop-phone" className="block font-medium text-slate-700 text-xs">
            Contact Phone
          </label>
          <input
            id="shop-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={30}
            disabled={disabled}
            value={form.contactPhone}
            onChange={(e) => onChange({ contactPhone: e.target.value })}
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="shop-gstin" className="block font-medium text-slate-700 text-xs">
            GSTIN (Optional)
          </label>
          <input
            id="shop-gstin"
            type="text"
            maxLength={30}
            disabled={disabled}
            value={form.gstin}
            onChange={(e) => onChange({ gstin: e.target.value.toUpperCase() })}
            className={`${inputCls} font-mono`}
          />
        </div>
        <div>
          <label htmlFor="shop-website" className="block font-medium text-slate-700 text-xs">
            Website URL (Optional)
          </label>
          <input
            id="shop-website"
            type="url"
            inputMode="url"
            maxLength={255}
            disabled={disabled}
            value={form.websiteUrl}
            onChange={(e) => onChange({ websiteUrl: e.target.value })}
            placeholder="https://example.com"
            className={inputCls}
          />
        </div>
      </div>

      {!isEditing && (
        <label className="flex items-start gap-2.5 pt-1 text-slate-700 text-xs">
          <input
            type="checkbox"
            required
            disabled={disabled}
            checked={form.acceptTerms}
            onChange={(e) => onChange({ acceptTerms: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span>Accept Terms &amp; Privacy Policy (v{LEGAL_DOCUMENT_VERSIONS.TERMS}).</span>
        </label>
      )}
    </div>
  );
}
