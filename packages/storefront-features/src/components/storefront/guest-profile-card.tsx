'use client';

import React, { useEffect, useState } from 'react';
import type { GuestProfileDto } from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { useStorefront } from '../../provider';

export interface GuestProfileCardProps {
  profile: GuestProfileDto | null;
  onProfileChange: (profile: GuestProfileDto) => void;
}

function EmailVerificationBadge({ verified }: { verified: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        verified
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-amber-200 bg-amber-50 text-amber-800'
      }`}
    >
      {verified ? 'Email Verified' : 'Email Unverified'}
    </span>
  );
}

export function GuestProfileCard({ profile, onProfileChange }: GuestProfileCardProps) {
  const storefront = useStorefront();
  const { notify } = useNotification();
  const [name, setName] = useState(profile?.customerName ?? '');
  const [email, setEmail] = useState(profile?.customerEmail ?? '');
  const [phone, setPhone] = useState(profile?.customerPhone ?? '');
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    setName(profile?.customerName ?? '');
    setEmail(profile?.customerEmail ?? '');
    setPhone(profile?.customerPhone ?? '');
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await storefront.updateGuestProfile({
        customerName: name.trim() || null,
        customerEmail: email.trim() || null,
        customerPhone: phone.trim() || null,
      });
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

  const handleVerifyEmail = async () => {
    setVerifying(true);
    try {
      const res = await storefront.requestGuestEmailVerification();
      notify({
        type: res.emailDeliveryStatus === 'failed' ? 'error' : 'info',
        message: res.message,
      });
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not send verification email.',
      });
    } finally {
      setVerifying(false);
    }
  };

  const hasSavedEmail = Boolean(profile?.customerEmail);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Guest Profile</h2>
          <p className="text-xs text-slate-500">
            Stored securely via this browser&apos;s session cookie — no login or password needed.
          </p>
        </div>
        {hasSavedEmail && <EmailVerificationBadge verified={Boolean(profile?.emailVerified)} />}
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
            onChange={(e) => setName(e.target.value)}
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
            onChange={(e) => setEmail(e.target.value)}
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
            onChange={(e) => setPhone(e.target.value)}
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
          {hasSavedEmail && !profile?.emailVerified && (
            <button
              type="button"
              disabled={verifying}
              onClick={handleVerifyEmail}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-blue-600 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
            >
              {verifying ? 'Sending...' : 'Verify Email for Cross-Device Links'}
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
