'use client';

import React, { useState } from 'react';
import {
  formatCustomerAddress,
  hasAnyAddressInput,
  parseCustomerAddressDraft,
  type CustomerAddressDraft,
} from '@palnadu/contracts';
import { CustomerAddressFields } from '@palnadu/ui/customer-address-fields';

export interface BasketAddressSectionProps {
  value: CustomerAddressDraft;
  errors: Partial<Record<keyof CustomerAddressDraft, string>>;
  disabled: boolean;
  forceOpen?: boolean;
  onChange: (next: CustomerAddressDraft) => void;
}

export function BasketAddressSection({
  value,
  errors,
  disabled,
  forceOpen = false,
  onChange,
}: BasketAddressSectionProps) {
  const [open, setOpen] = useState(() => hasAnyAddressInput(value));
  const isOpen = open || forceOpen || Object.keys(errors).length > 0;
  const parsed = parseCustomerAddressDraft(value);
  const summary = parsed.address ? formatCustomerAddress(parsed.address).replace(/\n/g, ', ') : '';

  return (
    <div className="space-y-3 border-t border-line pt-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-ink sm:text-sm">
            Quotation / Installation Site Address (optional)
          </h3>
          {!isOpen && summary && (
            <p className="mt-0.5 truncate text-xs text-ink-muted">{summary}</p>
          )}
        </div>
        <button
          type="button"
          aria-expanded={isOpen}
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          className="sq-press touch-target shrink-0 rounded-lg border border-line bg-surface-card px-3 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
        >
          {isOpen ? 'Hide' : summary ? 'Edit' : 'Add address'}
        </button>
      </div>

      {isOpen && (
        <CustomerAddressFields
          idPrefix="basket-address"
          value={value}
          errors={errors}
          disabled={disabled}
          onChange={onChange}
        />
      )}
    </div>
  );
}
