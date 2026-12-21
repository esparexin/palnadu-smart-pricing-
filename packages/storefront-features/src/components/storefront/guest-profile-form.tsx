'use client';

import React, { useMemo, useState } from 'react';
import { parseCustomerAddressDraft, type CustomerAddressDraft } from '@palnadu/contracts';
import { CustomerAddressFields } from '@palnadu/ui/customer-address-fields';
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
  address,
  saving,
  onEdit,
  onAddressChange,
  onSave,
}: {
  values: GuestProfileValues;
  address: CustomerAddressDraft;
  saving: boolean;
  onEdit: (field: 'name' | 'email' | 'phone', value: string) => void;
  onAddressChange: (next: CustomerAddressDraft) => void;
  onSave: () => Promise<void>;
}) {
  const validators = useMemo(() => GUEST_PROFILE_VALIDATORS, []);
  const [addressErrors, setAddressErrors] = useState<
    Partial<Record<keyof CustomerAddressDraft, string>>
  >({});
  const validation = useFormValidation<GuestProfileValues, keyof GuestProfileValues>({
    validators,
    fieldIds: GUEST_PROFILE_FIELD_IDS,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAddr = parseCustomerAddressDraft(address);
    setAddressErrors(parsedAddr.fieldErrors);
    const hasAddrErr = Object.keys(parsedAddr.fieldErrors).length > 0;
    if (!validation.validateForm(values) || hasAddrErr) return;
    try {
      await onSave();
    } catch (err) {
      validation.applyServerError(err, 'Failed to save contact details.');
    }
  };

  return (
    <div className="mt-3 space-y-3 border-t border-line pt-3">
      {validation.formError && (
        <InlineAlert
          tone="error"
          message={validation.formError}
          onDismiss={() => validation.setFormError(null)}
        />
      )}

      <form onSubmit={handleSubmit} noValidate aria-busy={saving} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <GuestProfileFields
            values={values}
            saving={saving}
            getError={validation.getError}
            onEdit={onEdit}
            onFieldChange={validation.onFieldChange}
            onFieldBlur={validation.onFieldBlur}
          />
        </div>

        <div className="space-y-2 border-t border-line pt-3">
          <div className="text-xs font-semibold text-ink">
            Quotation / Project Site Address (optional)
          </div>
          <CustomerAddressFields
            idPrefix="guest-profile-address"
            value={address}
            errors={addressErrors}
            disabled={saving}
            onChange={(next) => {
              onAddressChange(next);
              if (Object.keys(addressErrors).length > 0) {
                setAddressErrors(parseCustomerAddressDraft(next).fieldErrors);
              }
            }}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </div>
  );
}
