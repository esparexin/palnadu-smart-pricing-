'use client';

import React, { useEffect, useState } from 'react';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../../context/auth-context';

export function ProfileDetailsCard() {
  const { user, refreshUser } = useAuth();
  const { notify } = useNotification();
  const [name, setName] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.updateProfile({ name: name.trim() });
      await refreshUser();
      notify({ type: 'success', message: 'Profile updated successfully.' });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleResendVerification = async () => {
    setResending(true);
    try {
      const res = await apiClient.resendVerification();
      notify({ type: 'info', message: res.message });
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof ApiClientError ? err.message : 'Unable to send verification.',
      });
    } finally {
      setResending(false);
    }
  };

  const isPlatformAdmin = user?.accountType === 'platform_admin';
  const isVerified = Boolean(user?.emailVerifiedAt);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-base text-slate-900">Profile &amp; Verification</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Account type:{' '}
            <span className="font-semibold text-slate-800">
              {isPlatformAdmin ? 'Platform Administrator' : 'Shop Owner'}
            </span>
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
            isVerified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
          }`}
        >
          {isVerified ? 'Email Verified' : 'Email Unverified'}
        </span>
      </div>

      {!isVerified && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
          <span>Verify your email address to enable full account recovery confidence.</span>
          <button
            type="button"
            onClick={handleResendVerification}
            disabled={resending}
            className="touch-target rounded-md border border-amber-300 bg-white px-3 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            {resending ? 'Sending...' : 'Resend Verification'}
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
              className="mt-1 block w-full min-h-[44px] rounded-md border border-line bg-surface-card px-3 py-2 text-sm text-ink shadow-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus"
            />
          </div>
          <div>
            <label htmlFor="profile-email" className="block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <input
              id="profile-email"
              type="email"
              value={user?.email ?? ''}
              readOnly
              disabled
              className="mt-1 block w-full min-h-[44px] rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-muted"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="touch-target rounded-md bg-accent px-4 py-2 font-semibold text-sm text-white hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>
    </section>
  );
}
