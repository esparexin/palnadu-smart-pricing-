'use client';

import React, { useMemo, useState } from 'react';
import type { GuestProfileDto } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { useNavigationDrafts } from '../../context/navigation';
import { useStorefront } from '../../provider';

export interface GuestProfileCardProps {
  profile: GuestProfileDto | null;
  onProfileChange: (profile: GuestProfileDto) => void;
}

type GuestProfileValues = { customerName: string; customerEmail: string; customerPhone: string };
const FIELD_IDS = {
  customerName: 'guest-name',
  customerEmail: 'guest-email',
  customerPhone: 'guest-phone',
} as const;

export function GuestProfileCard({ profile, onProfileChange }: GuestProfileCardProps) {
  const drafts = useNavigationDrafts();
  const storefront = useStorefront();
  const { notify } = useNotification();
  const [edits, setEdits] = useState(drafts.profile);
  const [saving, setSaving] = useState(false);

  const name = edits?.name ?? profile?.customerName ?? '';
  const email = edits?.email ?? profile?.customerEmail ?? '';
  const phone = edits?.phone ?? profile?.customerPhone ?? '';

  const validators = useMemo(
    () => ({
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
    }),
    [],
  );

  const validation = useFormValidation<GuestProfileValues, keyof GuestProfileValues>({
    validators,
    fieldIds: FIELD_IDS,
  });

  const values: GuestProfileValues = {
    customerName: name,
    customerEmail: email,
    customerPhone: phone,
  };

  function edit(field: 'name' | 'email' | 'phone', value: string) {
    drafts.profile = { ...drafts.profile, [field]: value };
    setEdits(drafts.profile);
    const key =
      field === 'name' ? 'customerName' : field === 'email' ? 'customerEmail' : 'customerPhone';
    validation.onFieldChange(key, { ...values, [key]: value });
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.validateForm(values)) return;

    setSaving(true);
    try {
      const updated = await storefront.updateGuestProfile({
        customerName: name.trim() || null,
        customerEmail: email.trim() || null,
        customerPhone: phone.trim() || null,
      });
      delete drafts.profile;
      setEdits(undefined);
      onProfileChange(updated);
      notify({ type: 'success', message: 'Guest profile updated for this browser.' });
    } catch (err) {
      validation.applyServerError(err, 'Failed to update Guest Profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="border-b border-slate-100 pb-3">
        <h2 className="text-base font-bold text-slate-900">Guest Profile</h2>
        <p className="text-xs text-slate-500">Your details are linked to this browser.</p>
      </div>

      {validation.formError && (
        <InlineAlert
          tone="error"
          message={validation.formError}
          onDismiss={() => validation.setFormError(null)}
        />
      )}

      <form
        onSubmit={handleSave}
        noValidate
        aria-busy={saving}
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <FormField
          id="guest-name"
          label="Name / Business"
          error={validation.getError('customerName')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              autoComplete="name"
              maxLength={100}
              value={name}
              disabled={saving}
              onChange={(e) => edit('name', e.target.value)}
              placeholder="Your name or company"
              className={fieldInputClass(Boolean(validation.getError('customerName')), 'blue')}
            />
          )}
        </FormField>

        <FormField
          id="guest-email"
          label="Email (Optional)"
          error={validation.getError('customerEmail')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="email"
              autoComplete="email"
              spellCheck={false}
              autoCapitalize="none"
              value={email}
              disabled={saving}
              onChange={(e) => edit('email', e.target.value)}
              onBlur={() => validation.onFieldBlur('customerEmail', values)}
              placeholder="you@company.com"
              className={fieldInputClass(Boolean(validation.getError('customerEmail')), 'blue')}
            />
          )}
        </FormField>

        <FormField
          id="guest-phone"
          label="Phone (Optional)"
          error={validation.getError('customerPhone')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="tel"
              autoComplete="tel"
              value={phone}
              disabled={saving}
              onChange={(e) => edit('phone', e.target.value)}
              onBlur={() => validation.onFieldBlur('customerPhone', values)}
              placeholder="+919876543210"
              className={fieldInputClass(Boolean(validation.getError('customerPhone')), 'blue')}
            />
          )}
        </FormField>

        <div className="sm:col-span-3 flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Guest Profile'}
          </button>
        </div>
      </form>
    </section>
  );
}
