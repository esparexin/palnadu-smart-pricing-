'use client';

import React, { useState } from 'react';
import { PASSWORD_POLICY, validateNewPassword } from '@palnadu/contracts';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../../context/auth-context';

export function ChangePasswordCard() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!currentPassword) {
      setError('Current password is required.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.');
      return;
    }
    const issue = validateNewPassword(newPassword, { email: user?.email, name: user?.name });
    if (issue) {
      setError(issue);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify({
        type: 'success',
        message: 'Password updated. All other active sessions have been signed out.',
      });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold text-base text-slate-900">Change Password</h2>
          <p className="mt-0.5 text-slate-500 text-xs">
            Use {PASSWORD_POLICY.MIN_LENGTH}–{PASSWORD_POLICY.MAX_LENGTH} characters. Changing your
            password revokes other active sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowPasswords((prev) => !prev)}
          aria-pressed={showPasswords}
          className="touch-target rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-700 text-xs hover:bg-slate-50"
        >
          {showPasswords ? 'Hide passwords' : 'Show passwords'}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800 text-sm"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <input
          type="email"
          name="username"
          autoComplete="username"
          value={user?.email ?? ''}
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          className="hidden"
        />
        <div>
          <label htmlFor="current-password" className="block font-medium text-slate-700 text-sm">
            Current Password
          </label>
          <input
            id="current-password"
            name="currentPassword"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="current-password"
            required
            disabled={submitting}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 sm:text-sm"
          />
        </div>
        <div>
          <label htmlFor="new-password" className="block font-medium text-slate-700 text-sm">
            New Password
          </label>
          <input
            id="new-password"
            name="newPassword"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={PASSWORD_POLICY.MIN_LENGTH}
            maxLength={PASSWORD_POLICY.MAX_LENGTH}
            disabled={submitting}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 sm:text-sm"
          />
        </div>
        <div>
          <label htmlFor="confirm-password" className="block font-medium text-slate-700 text-sm">
            Confirm New Password
          </label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={PASSWORD_POLICY.MIN_LENGTH}
            maxLength={PASSWORD_POLICY.MAX_LENGTH}
            disabled={submitting}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 sm:text-sm"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="touch-target inline-flex w-full items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 sm:w-auto"
          >
            {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </section>
  );
}
