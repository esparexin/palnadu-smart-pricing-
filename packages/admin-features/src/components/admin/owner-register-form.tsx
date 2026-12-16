'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  isReservedShopSlug,
  LEGAL_DOCUMENT_VERSIONS,
  slugify,
  validateNewPin,
} from '@palnadu/contracts';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { FieldError, fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { CredentialPinInput } from './credential-pin-input';
import { OwnerRegisterShopFields } from './owner-register-shop-fields';

type RegisterValues = {
  name: string;
  email: string;
  pin: string;
  shopName: string;
  shopSlug: string;
  acceptTerms: boolean;
};

const FIELD_IDS = {
  name: 'owner-name',
  email: 'owner-email',
  pin: 'owner-pin',
  shopName: 'shop-name',
  shopSlug: 'shop-slug',
  acceptTerms: 'owner-accept-terms',
} as const;

export function OwnerRegisterForm() {
  const router = useRouter();
  const { notify } = useNotification();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopSlug, setShopSlug] = useState('');
  const [manualSlug, setManualSlug] = useState(false);
  const [contactPhone, setContactPhone] = useState('');
  const [registeredAddress, setRegisteredAddress] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validators = useMemo(
    () => ({
      name: (v: RegisterValues) =>
        v.name.trim().length >= 2 ? null : 'Your full name must be at least 2 characters.',
      email: (v: RegisterValues) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())
          ? null
          : 'Valid business email is required.',
      pin: (v: RegisterValues) => validateNewPin(v.pin),
      shopName: (v: RegisterValues) =>
        v.shopName.trim().length >= 2 ? null : 'Shop name must be at least 2 characters.',
      shopSlug: (v: RegisterValues) => {
        const clean = v.shopSlug.trim().toLowerCase();
        if (clean.length < 2) return 'Storefront URL slug must be at least 2 characters.';
        return isReservedShopSlug(clean)
          ? 'That storefront URL slug is reserved. Please choose another.'
          : null;
      },
      acceptTerms: (v: RegisterValues) =>
        v.acceptTerms ? null : 'You must accept the Terms & Conditions and Privacy Policy.',
    }),
    [],
  );

  const validation = useFormValidation<RegisterValues, keyof RegisterValues>({
    validators,
    fieldIds: FIELD_IDS,
  });

  const values: RegisterValues = { name, email, pin, shopName, shopSlug, acceptTerms };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validation.validateForm(values)) return;

    setSubmitting(true);
    try {
      await apiClient.registerOwner({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        pin,
        shopName: shopName.trim(),
        shopSlug: shopSlug.trim().toLowerCase(),
        contactPhone: contactPhone.trim() || undefined,
        registeredAddress: registeredAddress.trim() || undefined,
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      });
      notify({
        type: 'success',
        message: 'Shop account created! Complete your onboarding checklist.',
      });
      router.push('/admin/onboarding');
    } catch (err) {
      if (err instanceof ApiClientError) {
        validation.applyServerError(err, err.message);
      } else {
        validation.setFormError('Unable to register shop. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={submitting} className="space-y-4">
      {validation.formError && (
        <InlineAlert
          tone="error"
          message={validation.formError}
          onDismiss={() => validation.setFormError(null)}
        />
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="owner-name"
          label="Owner Full Name"
          required
          error={validation.getError('name')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => {
                const next = e.target.value;
                setName(next);
                validation.onFieldChange('name', { ...values, name: next });
              }}
              onBlur={() => validation.onFieldBlur('name', values)}
              disabled={submitting}
              className={fieldInputClass(Boolean(validation.getError('name')))}
            />
          )}
        </FormField>

        <FormField
          id="owner-email"
          label="Business Email"
          required
          error={validation.getError('email')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="email"
              autoComplete="email"
              spellCheck={false}
              autoCapitalize="none"
              required
              value={email}
              onChange={(e) => {
                const next = e.target.value;
                setEmail(next);
                validation.onFieldChange('email', { ...values, email: next });
              }}
              onBlur={() => validation.onFieldBlur('email', values)}
              disabled={submitting}
              className={fieldInputClass(Boolean(validation.getError('email')))}
            />
          )}
        </FormField>
      </div>
      <CredentialPinInput
        id="owner-pin"
        name="pin"
        label="6-Digit Security PIN"
        value={pin}
        onChange={(next) => {
          setPin(next);
          validation.onFieldChange('pin', { ...values, pin: next });
        }}
        onBlur={() => validation.onFieldBlur('pin', values)}
        error={validation.getError('pin')}
        autoComplete="new-password"
        disabled={submitting}
        helperText="Choose 6 digits (avoid repeated or sequential numbers like 111111 or 123456)."
      />
      <OwnerRegisterShopFields
        shopName={shopName}
        onShopNameChange={(value) => {
          const nextSlug = manualSlug ? shopSlug : slugify(value);
          setShopName(value);
          if (!manualSlug) {
            setShopSlug(nextSlug);
            validation.onFieldChange('shopSlug', {
              ...values,
              shopName: value,
              shopSlug: nextSlug,
            });
          }
          validation.onFieldChange('shopName', { ...values, shopName: value, shopSlug: nextSlug });
        }}
        onShopNameBlur={() => validation.onFieldBlur('shopName', values)}
        shopNameError={validation.getError('shopName')}
        shopSlug={shopSlug}
        onShopSlugChange={(value) => {
          setManualSlug(true);
          setShopSlug(value);
          validation.onFieldChange('shopSlug', { ...values, shopSlug: value });
        }}
        onShopSlugBlur={() => validation.onFieldBlur('shopSlug', values)}
        shopSlugError={validation.getError('shopSlug')}
        contactPhone={contactPhone}
        onContactPhoneChange={setContactPhone}
        registeredAddress={registeredAddress}
        onRegisteredAddressChange={setRegisteredAddress}
        submitting={submitting}
      />
      <div>
        <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-700">
          <input
            id="owner-accept-terms"
            type="checkbox"
            checked={acceptTerms}
            aria-invalid={Boolean(validation.getError('acceptTerms'))}
            aria-describedby={
              validation.getError('acceptTerms') ? 'owner-accept-terms-error' : undefined
            }
            onChange={(e) => {
              const checked = e.target.checked;
              setAcceptTerms(checked);
              validation.onFieldChange('acceptTerms', { ...values, acceptTerms: checked });
            }}
            disabled={submitting}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700"
          />
          <span>
            I agree to the{' '}
            <a href="/terms" className="font-semibold text-emerald-700 underline">
              Terms &amp; Conditions
            </a>{' '}
            and{' '}
            <a href="/privacy" className="font-semibold text-emerald-700 underline">
              Privacy Policy
            </a>
            .
          </span>
        </label>
        <FieldError id="owner-accept-terms-error" error={validation.getError('acceptTerms')} />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="touch-target w-full justify-center rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
      >
        {submitting ? 'Creating Shop Account...' : 'Create Shop & Continue'}
      </button>
    </form>
  );
}
