'use client';

import React, { useState } from 'react';
import type { GuestProfileDto } from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { useNavigationDrafts } from '../../context/navigation';
import { useStorefront } from '../../provider';

export interface GuestProfileCardProps {
  profile: GuestProfileDto | null;
  onProfileChange: (profile: GuestProfileDto) => void;
}

export function GuestProfileCard({ profile, onProfileChange }: GuestProfileCardProps) {
  const drafts = useNavigationDrafts();
  const storefront = useStorefront();
  const { notify } = useNotification();
  const [edits, setEdits] = useState(drafts.profile);
  const [saving, setSaving] = useState(false);
  const name = edits?.name ?? profile?.customerName ?? '';
  const email = edits?.email ?? profile?.customerEmail ?? '';
  const phone = edits?.phone ?? profile?.customerPhone ?? '';
  function edit(field: 'name' | 'email' | 'phone', value: string) {
    drafts.profile = { ...drafts.profile, [field]: value };
    setEdits(drafts.profile);
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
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
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update Guest Profile.',
      });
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

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="guest-name" className="block text-xs font-semibold text-slate-700">
            Name / Business
          </label>
          <input
            id="guest-name"
            type="text"
            maxLength={100}
            value={name}
            disabled={saving}
            onChange={(e) => edit('name', e.target.value)}
            placeholder="Your name or company"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px] focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="guest-email" className="block text-xs font-semibold text-slate-700">
            Email (Optional)
          </label>
          <input
            id="guest-email"
            type="email"
            value={email}
            disabled={saving}
            onChange={(e) => edit('email', e.target.value)}
            placeholder="you@company.com"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px] focus:border-blue-500 focus:outline-none"
          />
        </div>
        <div>
          <label htmlFor="guest-phone" className="block text-xs font-semibold text-slate-700">
            Phone (Optional)
          </label>
          <input
            id="guest-phone"
            type="tel"
            value={phone}
            disabled={saving}
            onChange={(e) => edit('phone', e.target.value)}
            placeholder="+919876543210"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px] focus:border-blue-500 focus:outline-none"
          />
        </div>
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
