'use client';

import React, { useEffect, useMemo, useState } from 'react';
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

const PROFILE_VALIDATORS = {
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

function GuestProfileForm({
  values,
  saving,
  onEdit,
  onSave,
}: {
  values: GuestProfileValues;
  saving: boolean;
  onEdit: (field: 'name' | 'email' | 'phone', value: string) => void;
  onSave: () => Promise<void>;
}) {
  const validators = useMemo(() => PROFILE_VALIDATORS, []);
  const validation = useFormValidation<GuestProfileValues, keyof GuestProfileValues>({
    validators,
    fieldIds: FIELD_IDS,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.validateForm(values)) return;
    try {
      await onSave();
    } catch (err) {
      validation.applyServerError(err, 'Failed to save contact details.');
    }
  };

  return (
    <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
      {validation.formError && (
        <InlineAlert
          tone="error"
          message={validation.formError}
          onDismiss={() => validation.setFormError(null)}
        />
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={saving}
        className="grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <FormField
          id="guest-name"
          label="Name or company"
          error={validation.getError('customerName')}
        >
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
                validation.onFieldChange('customerName', {
                  ...values,
                  customerName: e.target.value,
                });
              }}
              placeholder="Your name or company"
              className={fieldInputClass(Boolean(validation.getError('customerName')), 'blue')}
            />
          )}
        </FormField>

        <FormField
          id="guest-email"
          label="Email (optional)"
          error={validation.getError('customerEmail')}
        >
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
                validation.onFieldChange('customerEmail', {
                  ...values,
                  customerEmail: e.target.value,
                });
              }}
              onBlur={() => validation.onFieldBlur('customerEmail', values)}
              placeholder="you@company.com"
              className={fieldInputClass(Boolean(validation.getError('customerEmail')), 'blue')}
            />
          )}
        </FormField>

        <FormField
          id="guest-phone"
          label="Phone (optional)"
          error={validation.getError('customerPhone')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="tel"
              autoComplete="tel"
              value={values.customerPhone}
              disabled={saving}
              onChange={(e) => {
                onEdit('phone', e.target.value);
                validation.onFieldChange('customerPhone', {
                  ...values,
                  customerPhone: e.target.value,
                });
              }}
              onBlur={() => validation.onFieldBlur('customerPhone', values)}
              placeholder="+91 98765 43210"
              className={fieldInputClass(Boolean(validation.getError('customerPhone')), 'blue')}
            />
          )}
        </FormField>

        <div className="flex items-center gap-2 sm:col-span-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}

function resolveProfileValues(
  edits: { name?: string; email?: string; phone?: string } | undefined,
  profile: GuestProfileDto | null,
): GuestProfileValues {
  return {
    customerName: edits?.name ?? profile?.customerName ?? '',
    customerEmail: edits?.email ?? profile?.customerEmail ?? '',
    customerPhone: edits?.phone ?? profile?.customerPhone ?? '',
  };
}

function getProfileToggleLabel(expanded: boolean, hasSummary: boolean): string {
  if (expanded) return 'Close';
  return hasSummary ? 'Edit' : 'Add';
}

export function GuestProfileCard({ profile, onProfileChange }: GuestProfileCardProps) {
  const drafts = useNavigationDrafts();
  const storefront = useStorefront();
  const { notify } = useNotification();
  const [edits, setEdits] = useState(drafts.profile);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#guest-profile') {
      setExpanded(true);
    }
  }, []);

  const values = resolveProfileValues(edits, profile);
  const summary = [values.customerName, values.customerEmail, values.customerPhone]
    .filter(Boolean)
    .join(' · ');

  function edit(field: 'name' | 'email' | 'phone', value: string) {
    drafts.profile = { ...drafts.profile, [field]: value };
    setEdits(drafts.profile);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const updated = await storefront.updateGuestProfile({
        customerName: values.customerName.trim() || null,
        customerEmail: values.customerEmail.trim() || null,
        customerPhone: values.customerPhone.trim() || null,
      });
      delete drafts.profile;
      setEdits(undefined);
      onProfileChange(updated);
      setExpanded(false);
      notify({ type: 'success', message: 'Contact details saved.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      id="guest-profile"
      className="scroll-mt-20 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-900">Profile (Guest)</h2>
          <p className="truncate text-xs text-slate-500">
            {summary || 'Save your name, email, or phone for faster quote requests.'}
          </p>
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          {getProfileToggleLabel(expanded, Boolean(summary))}
        </button>
      </div>

      {expanded && (
        <GuestProfileForm values={values} saving={saving} onEdit={edit} onSave={handleSave} />
      )}
    </section>
  );
}
