'use client';

import React, { useState } from 'react';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../../context/auth-context';
import { PASSWORD_UI, PIN_UI, validateCredentialChange } from './credential-form-config';
import { CredentialPinInput } from './credential-pin-input';

export function ChangePasswordCard() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPinOwner = user?.accountType !== 'platform_admin';
  const ui = isPinOwner ? PIN_UI : PASSWORD_UI;

  const fields = [
    {
      id: 'current-password',
      name: 'currentPassword',
      label: ui.currentLabel,
      autoComplete: 'current-password',
      minLength: 1,
      value: currentPassword,
      setter: setCurrentPassword,
    },
    {
      id: 'new-password',
      name: 'newPassword',
      label: ui.newLabel,
      autoComplete: 'new-password',
      minLength: ui.minLength,
      value: newPassword,
      setter: setNewPassword,
    },
    {
      id: 'confirm-password',
      name: 'confirmPassword',
      label: ui.confirmLabel,
      autoComplete: 'new-password',
      minLength: ui.minLength,
      value: confirmPassword,
      setter: setConfirmPassword,
    },
  ] as const;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const issue = validateCredentialChange({
      currentPassword,
      newPassword,
      confirmPassword,
      isPinOwner,
      email: user?.email,
      name: user?.name,
    });
    if (issue) return setError(issue);

    setSubmitting(true);
    try {
      await apiClient.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      notify({ type: 'success', message: ui.success });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to update credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div>
        <h2 className="font-semibold text-base text-slate-900">{ui.heading}</h2>
        <p className="mt-0.5 text-slate-500 text-xs">{ui.subtitle}</p>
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
        {fields.map((field) => (
          <CredentialPinInput
            key={field.id}
            id={field.id}
            name={field.name}
            label={field.label}
            value={field.value}
            onChange={field.setter}
            isPin={isPinOwner}
            minLength={field.minLength}
            maxLength={ui.maxLength}
            autoComplete={field.autoComplete}
            disabled={submitting}
          />
        ))}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="touch-target inline-flex w-full items-center justify-center rounded-md bg-emerald-700 px-5 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60 sm:w-auto"
          >
            {submitting ? 'Updating...' : ui.button}
          </button>
        </div>
      </form>
    </section>
  );
}
