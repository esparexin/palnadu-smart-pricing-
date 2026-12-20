'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { slugify } from '@palnadu/contracts';
import { ApiClientError } from '@palnadu/api-client';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { OwnerIdentityFields, OwnerTermsCheckbox } from './owner-register-fields';
import { OwnerRegisterShopFields } from './owner-register-shop-fields';
import {
  OWNER_REGISTER_FIELD_IDS,
  OWNER_REGISTER_VALIDATORS,
  submitOwnerRegistration,
  type RegisterValues,
} from './owner-register-validation';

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

  const validators = useMemo(() => OWNER_REGISTER_VALIDATORS, []);
  const validation = useFormValidation<RegisterValues, keyof RegisterValues>({
    validators,
    fieldIds: OWNER_REGISTER_FIELD_IDS,
  });

  const values: RegisterValues = { name, email, pin, shopName, shopSlug, acceptTerms };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!validation.validateForm(values)) return;

    setSubmitting(true);
    try {
      await submitOwnerRegistration(values, contactPhone, registeredAddress);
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

      <OwnerIdentityFields
        name={name}
        email={email}
        pin={pin}
        submitting={submitting}
        nameError={validation.getError('name')}
        emailError={validation.getError('email')}
        pinError={validation.getError('pin')}
        onNameChange={(next) => {
          setName(next);
          validation.onFieldChange('name', { ...values, name: next });
        }}
        onEmailChange={(next) => {
          setEmail(next);
          validation.onFieldChange('email', { ...values, email: next });
        }}
        onPinChange={(next) => {
          setPin(next);
          validation.onFieldChange('pin', { ...values, pin: next });
        }}
        onBlur={(field) => validation.onFieldBlur(field, values)}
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

      <OwnerTermsCheckbox
        acceptTerms={acceptTerms}
        error={validation.getError('acceptTerms')}
        submitting={submitting}
        onChange={(checked) => {
          setAcceptTerms(checked);
          validation.onFieldChange('acceptTerms', { ...values, acceptTerms: checked });
        }}
      />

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
