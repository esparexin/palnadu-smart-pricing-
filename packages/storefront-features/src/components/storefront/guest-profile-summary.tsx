'use client';

import React from 'react';
import type { CustomerAddressDraft, GuestProfileDto } from '@palnadu/contracts';
import type { GuestProfileValues } from './guest-profile-form';

export function resolveProfileValues(
  edits:
    { name?: string; email?: string; phone?: string; address?: CustomerAddressDraft } | undefined,
  profile: GuestProfileDto | null,
): GuestProfileValues {
  return {
    customerName: edits?.name ?? profile?.customerName ?? '',
    customerEmail: edits?.email ?? profile?.customerEmail ?? '',
    customerPhone: edits?.phone ?? profile?.customerPhone ?? '',
  };
}

export function hasAnyProfileData(
  profile: {
    customerName?: string | null;
    customerEmail?: string | null;
    customerPhone?: string | null;
    customerAddress?: unknown;
  } | null,
): boolean {
  return Boolean(
    profile &&
    (profile.customerName ||
      profile.customerEmail ||
      profile.customerPhone ||
      profile.customerAddress),
  );
}

export function GuestProfileSummaryList({
  values,
  formattedAddress,
}: {
  values: GuestProfileValues;
  formattedAddress: string;
}) {
  const rows = [
    { label: 'Name', value: values.customerName, cls: 'font-medium text-ink' },
    { label: 'Email', value: values.customerEmail, cls: 'break-all font-medium text-ink' },
    { label: 'Phone', value: values.customerPhone, cls: 'font-medium text-ink' },
    { label: 'Address', value: formattedAddress, cls: 'whitespace-pre-line font-medium text-ink' },
  ].filter((row) => Boolean(row.value));

  if (rows.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        Save your contact details once to prefill quote requests.
      </p>
    );
  }

  return (
    <dl className="space-y-1 text-sm">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-wrap gap-x-2">
          <dt className="text-ink-muted">{row.label}:</dt>
          <dd className={row.cls}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
