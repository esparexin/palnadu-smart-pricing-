'use client';

import React, { useEffect, useState } from 'react';
import {
  addressToDraft,
  formatCustomerAddress,
  parseCustomerAddressDraft,
  type CustomerAddressDraft,
  type GuestProfileDto,
} from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { useNavigationDrafts } from '../../context/navigation';
import { useStorefront } from '../../provider';
import { GuestProfileForm, type GuestProfileValues } from './guest-profile-form';

export interface GuestProfileCardProps {
  profile: GuestProfileDto | null;
  loaded?: boolean;
  defaultOpenWhenEmpty?: boolean;
  onProfileChange: (profile: GuestProfileDto) => void;
}

function resolveProfileValues(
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

export function GuestProfileCard({
  profile,
  loaded = true,
  defaultOpenWhenEmpty = false,
  onProfileChange,
}: GuestProfileCardProps) {
  const drafts = useNavigationDrafts();
  const storefront = useStorefront();
  const { notify } = useNotification();
  const [edits, setEdits] = useState(drafts.profile);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const values = resolveProfileValues(edits, profile);
  const addressDraft = edits?.address ?? addressToDraft(profile?.customerAddress);
  const formattedAddress = formatCustomerAddress(
    parseCustomerAddressDraft(addressDraft).address ?? profile?.customerAddress,
  );
  const hasSavedProfile = Boolean(
    profile?.customerName ||
    profile?.customerEmail ||
    profile?.customerPhone ||
    profile?.customerAddress,
  );
  const summary = [
    values.customerName,
    values.customerEmail,
    values.customerPhone,
    formattedAddress ? formattedAddress.replace(/\n/g, ', ') : '',
  ]
    .filter(Boolean)
    .join(' · ');

  useEffect(() => {
    if (!loaded) return;
    if (defaultOpenWhenEmpty && !hasSavedProfile) {
      setExpanded(true);
    }
  }, [loaded, defaultOpenWhenEmpty, hasSavedProfile]);

  function edit(field: 'name' | 'email' | 'phone', value: string) {
    drafts.profile = { ...drafts.profile, [field]: value };
    setEdits(drafts.profile);
  }

  function editAddress(next: CustomerAddressDraft) {
    drafts.profile = { ...drafts.profile, address: next };
    setEdits(drafts.profile);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const parsedAddr = parseCustomerAddressDraft(addressDraft);
      const updated = await storefront.updateGuestProfile({
        customerName: values.customerName.trim() || null,
        customerEmail: values.customerEmail.trim() || null,
        customerPhone: values.customerPhone.trim() || null,
        customerAddress: parsedAddr.address,
      });
      delete drafts.profile;
      setEdits(undefined);
      onProfileChange(updated);
      setExpanded(false);
      notify({ type: 'success', message: 'Contact details saved.' });
    } catch (err) {
      notify({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to save contact details. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      aria-label="Saved contact details"
      className="divide-y divide-line border-y border-line"
    >
      <div className="flex items-start justify-between gap-3 py-3">
        <div className="min-w-0 space-y-1">
          <div className="text-xs font-medium text-ink-muted">Contact Details</div>
          {summary ? (
            <dl className="space-y-1 text-sm">
              {values.customerName && (
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-ink-muted">Name:</dt>
                  <dd className="font-medium text-ink">{values.customerName}</dd>
                </div>
              )}
              {values.customerEmail && (
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-ink-muted">Email:</dt>
                  <dd className="break-all font-medium text-ink">{values.customerEmail}</dd>
                </div>
              )}
              {values.customerPhone && (
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-ink-muted">Phone:</dt>
                  <dd className="font-medium text-ink">{values.customerPhone}</dd>
                </div>
              )}
              {formattedAddress && (
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-ink-muted">Address:</dt>
                  <dd className="whitespace-pre-line font-medium text-ink">{formattedAddress}</dd>
                </div>
              )}
            </dl>
          ) : (
            <p className="text-sm text-ink-muted">
              Save your contact details once to prefill quote requests.
            </p>
          )}
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="touch-target shrink-0 rounded-lg border border-line bg-surface-card px-3 text-xs font-semibold text-ink hover:bg-surface"
        >
          {expanded ? 'Close' : summary ? 'Edit' : 'Add details'}
        </button>
      </div>

      {expanded && (
        <div className="pb-4">
          <GuestProfileForm
            values={values}
            address={addressDraft}
            saving={saving}
            onEdit={edit}
            onAddressChange={editAddress}
            onSave={handleSave}
          />
        </div>
      )}
    </section>
  );
}
