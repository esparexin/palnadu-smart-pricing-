'use client';

import React, { useMemo, useState } from 'react';
import { validateNewPassword, validateNewPin } from '@palnadu/contracts';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { useAuth } from '../../context/auth-context';
import { PASSWORD_UI, PIN_UI } from './credential-form-config';
import { CredentialPinInput } from './credential-pin-input';

type CredentialValues = { currentPassword: string; newPassword: string; confirmPassword: string };
const FIELD_IDS = {
  currentPassword: 'current-password',
  newPassword: 'new-password',
  confirmPassword: 'confirm-password',
} as const;

export function ChangePasswordCard() {
  const { user } = useAuth();
  const { notify } = useNotification();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isPinOwner = user?.accountType !== 'platform_admin';
  const ui = isPinOwner ? PIN_UI : PASSWORD_UI;
  const kind = isPinOwner ? 'PIN' : 'password';

  const validators = useMemo(
    () => ({
      currentPassword: (v: CredentialValues) =>
        v.currentPassword
          ? null
          : isPinOwner
            ? 'Current 6-digit PIN is required.'
            : 'Current password is required.',
      newPassword: (v: CredentialValues) => {
        if (v.newPassword === v.currentPassword && v.currentPassword) {
          return `New ${kind} must be different from your current ${kind}.`;
        }
        return isPinOwner
          ? validateNewPin(v.newPassword)
          : validateNewPassword(v.newPassword, { email: user?.email, name: user?.name });
      },
      confirmPassword: (v: CredentialValues) =>
        v.newPassword === v.confirmPassword ? null : `New ${kind} and confirmation do not match.`,
    }),
    [isPinOwner, kind, user?.email, user?.name],
  );

  const validation = useFormValidation<
    CredentialValues,
    'currentPassword' | 'newPassword' | 'confirmPassword'
  >({ validators, fieldIds: FIELD_IDS });

  const values: CredentialValues = { currentPassword, newPassword, confirmPassword };

  const fields = [
    {
      id: 'current-password',
      name: 'currentPassword' as const,
      label: ui.currentLabel,
      autoComplete: 'current-password',
      minLength: 1,
      value: currentPassword,
      setter: setCurrentPassword,
    },
    {
      id: 'new-password',
      name: 'newPassword' as const,
      label: ui.newLabel,
      autoComplete: 'new-password',
      minLength: ui.minLength,
      value: newPassword,
      setter: setNewPassword,
    },
    {
      id: 'confirm-password',
      name: 'confirmPassword' as const,
      label: ui.confirmLabel,
      autoComplete: 'new-password',
      minLength: ui.minLength,
      value: confirmPassword,
      setter: setConfirmPassword,
    },
  ];

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validation.validateForm(values)) return;

    setSubmitting(true);
    try {
      await apiClient.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      validation.resetValidation();
      notify({ type: 'success', message: ui.success });
    } catch (err) {
      if (err instanceof ApiClientError) {
        validation.applyServerError(err, err.message);
      } else {
        validation.setFormError('Unable to update credentials.');
      }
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
      {validation.formError && (
        <InlineAlert
          tone="error"
          message={validation.formError}
          onDismiss={() => validation.setFormError(null)}
          className="mt-4"
        />
      )}
      <form onSubmit={handleSubmit} noValidate aria-busy={submitting} className="mt-4 space-y-4">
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
            onChange={(next) => {
              field.setter(next);
              validation.onFieldChange(field.name, { ...values, [field.name]: next });
            }}
            onBlur={() => validation.onFieldBlur(field.name, values)}
            error={validation.getError(field.name)}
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
