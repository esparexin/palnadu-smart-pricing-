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
import { GuestProfileForm } from './guest-profile-form';
import {
  GuestProfileSummaryList,
  hasAnyProfileData,
  resolveProfileValues,
} from './guest-profile-summary';

export interface GuestProfileCardProps {
  profile: GuestProfileDto | null;
  loaded?: boolean;
  defaultOpenWhenEmpty?: boolean;
  onProfileChange: (profile: GuestProfileDto) => void;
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
  const hasSavedProfile = hasAnyProfileData(profile);
  const hasAnyValue = Boolean(hasAnyProfileData(values) || formattedAddress);

  useEffect(() => {
    if (loaded && defaultOpenWhenEmpty && !hasSavedProfile) {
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
          <GuestProfileSummaryList values={values} formattedAddress={formattedAddress} />
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="touch-target shrink-0 rounded-lg border border-line bg-surface-card px-3 text-xs font-semibold text-ink hover:bg-surface"
        >
          {expanded ? 'Close' : hasAnyValue ? 'Edit' : 'Add details'}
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
