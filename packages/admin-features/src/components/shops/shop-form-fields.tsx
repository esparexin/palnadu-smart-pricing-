'use client';

import React from 'react';
import { isReservedShopSlug, slugify } from '@palnadu/contracts';
import { ShopContactTaxFields } from './shop-contact-fields';
import type { ShopFormState } from './shop-form-helpers';

export type { ShopFormState };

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

      <ShopContactTaxFields
        form={form}
        isEditing={isEditing}
        disabled={disabled}
        onChange={onChange}
      />
    </div>
  );
}
