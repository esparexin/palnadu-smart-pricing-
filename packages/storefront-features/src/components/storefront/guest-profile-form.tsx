'use client';

import React, { useMemo } from 'react';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import {
  GUEST_PROFILE_FIELD_IDS,
  GUEST_PROFILE_VALIDATORS,
  GuestProfileFields,
  type GuestProfileValues,
} from './guest-profile-fields';

export type { GuestProfileValues };

export function GuestProfileForm({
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
  const validators = useMemo(() => GUEST_PROFILE_VALIDATORS, []);
  const validation = useFormValidation<GuestProfileValues, keyof GuestProfileValues>({
    validators,
    fieldIds: GUEST_PROFILE_FIELD_IDS,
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
        <GuestProfileFields
          values={values}
          saving={saving}
          getError={validation.getError}
          onEdit={onEdit}
          onFieldChange={validation.onFieldChange}
          onFieldBlur={validation.onFieldBlur}
        />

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
