'use client';

import React, { useEffect, useState } from 'react';
import type { GuestProfileDto } from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { useNavigationDrafts } from '../../context/navigation';
import { useStorefront } from '../../provider';
import { GuestProfileForm, type GuestProfileValues } from './guest-profile-form';

export interface GuestProfileCardProps {
  profile: GuestProfileDto | null;
  onProfileChange: (profile: GuestProfileDto) => void;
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
