'use client';

import React from 'react';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

export type GuestProfileValues = {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
};

export const GUEST_PROFILE_FIELD_IDS = {
  customerName: 'guest-name',
  customerEmail: 'guest-email',
  customerPhone: 'guest-phone',
} as const;

export const GUEST_PROFILE_VALIDATORS = {
  customerEmail: (v: GuestProfileValues) => {
    const clean = v.customerEmail.trim();
    if (!clean) return null;
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean) ? null : 'Enter a valid email address.';
  },
  customerPhone: (v: GuestProfileValues) => {
    const clean = v.customerPhone.trim();
    if (!clean) return null;
    return clean.replace(/\D/g, '').length >= 10
      ? null
      : 'Phone number must have at least 10 digits.';
  },
};

export function GuestProfileFields({
  values,
  saving,
  getError,
  onEdit,
  onFieldChange,
  onFieldBlur,
}: {
  values: GuestProfileValues;
  saving: boolean;
  getError: (field: keyof GuestProfileValues) => string | null;
  onEdit: (field: 'name' | 'email' | 'phone', value: string) => void;
  onFieldChange: (field: keyof GuestProfileValues, nextValues: GuestProfileValues) => void;
  onFieldBlur: (field: keyof GuestProfileValues, values: GuestProfileValues) => void;
}) {
  return (
    <>
      <FormField id="guest-name" label="Name or company" error={getError('customerName')}>
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            autoComplete="name"
            maxLength={100}
            value={values.customerName}
            disabled={saving}
            onChange={(e) => {
              onEdit('name', e.target.value);
              onFieldChange('customerName', { ...values, customerName: e.target.value });
            }}
            placeholder="Your name or company"
            className={fieldInputClass(Boolean(getError('customerName')), 'blue')}
          />
        )}
      </FormField>

      <FormField id="guest-email" label="Email (optional)" error={getError('customerEmail')}>
        {(controlProps) => (
          <input
            {...controlProps}
            type="email"
            autoComplete="email"
            spellCheck={false}
            autoCapitalize="none"
            value={values.customerEmail}
            disabled={saving}
            onChange={(e) => {
              onEdit('email', e.target.value);
              onFieldChange('customerEmail', { ...values, customerEmail: e.target.value });
            }}
            onBlur={() => onFieldBlur('customerEmail', values)}
            placeholder="you@company.com"
            className={fieldInputClass(Boolean(getError('customerEmail')), 'blue')}
          />
        )}
      </FormField>

      <FormField id="guest-phone" label="Phone (optional)" error={getError('customerPhone')}>
        {(controlProps) => (
          <input
            {...controlProps}
            type="tel"
            autoComplete="tel"
            value={values.customerPhone}
            disabled={saving}
            onChange={(e) => {
              onEdit('phone', e.target.value);
              onFieldChange('customerPhone', { ...values, customerPhone: e.target.value });
            }}
            onBlur={() => onFieldBlur('customerPhone', values)}
            placeholder="+91 98765 43210"
            className={fieldInputClass(Boolean(getError('customerPhone')), 'blue')}
          />
        )}
      </FormField>
    </>
  );
}
