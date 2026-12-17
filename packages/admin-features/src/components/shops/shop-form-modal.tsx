'use client';

import React, { useId, useRef, useState } from 'react';
import {
  isReservedShopSlug,
  LEGAL_DOCUMENT_VERSIONS,
  type ShopWithMembership,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { ShopFormFields, type ShopFormState } from './shop-form-fields';

export interface ShopFormModalProps {
  shop?: ShopWithMembership | null;
  onClose: () => void;
  onSuccess: () => void;
}

function toInitialState(shop?: ShopWithMembership | null): ShopFormState {
  return {
    name: shop?.name ?? '',
    slug: shop?.slug ?? '',
    contactEmail: shop?.contactEmail ?? '',
    contactPhone: shop?.contactPhone ?? '',
    gstin: shop?.gstin ?? '',
    websiteUrl: shop?.websiteUrl ?? '',
    acceptTerms: Boolean(shop),
  };
}

function optionalField(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function ShopFormModal({ shop, onClose, onSuccess }: ShopFormModalProps) {
  const isEditing = Boolean(shop);
  const initial = toInitialState(shop);
  const [form, setForm] = useState<ShopFormState>(initial);
  const [isManualSlug, setIsManualSlug] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submitting = useRef(false);
  const formId = useId();
  const idempotencyKey = useRef(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );

  const isDirty =
    form.name !== initial.name ||
    form.slug !== initial.slug ||
    form.contactEmail !== initial.contactEmail ||
    form.contactPhone !== initial.contactPhone ||
    form.gstin !== initial.gstin ||
    form.websiteUrl !== initial.websiteUrl;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    if (!form.name.trim()) {
      setError('Shop name is required.');
      return;
    }
    if (!isEditing && isReservedShopSlug(form.slug.trim().toLowerCase())) {
      setError('This shop URL slug is reserved');
      return;
    }

    submitting.current = true;
    setIsSubmitting(true);
    setError(null);

    try {
      const common = {
        name: form.name.trim(),
        contactEmail: optionalField(form.contactEmail),
        contactPhone: optionalField(form.contactPhone),
        gstin: optionalField(form.gstin),
        websiteUrl: optionalField(form.websiteUrl),
      };
      if (shop) {
        await apiClient.shops.update(shop.id, common);
      } else {
        await apiClient.shops.create({
          ...common,
          slug: form.slug.trim().toLowerCase(),
          acceptTerms: true,
          termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
          privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
          idempotencyKey: idempotencyKey.current,
        });
      }
      onSuccess();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save shop');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <WorkflowDialog
      title={isEditing ? 'Edit Shop Profile' : 'Create Shop'}
      onClose={onClose}
      dirty={isDirty}
      busy={isSubmitting}
      footer={
        <div className="flex justify-end">
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            className="touch-target rounded-md bg-emerald-600 px-4 py-2 font-medium text-sm text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Shop'}
          </button>
        </div>
      }
    >
      {error && (
        <InlineAlert
          tone="error"
          message={error}
          onDismiss={() => setError(null)}
          className="mt-4"
        />
      )}

      <form
        id={formId}
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSubmitting}
        className="mt-4"
      >
        <ShopFormFields
          form={form}
          isEditing={isEditing}
          disabled={isSubmitting}
          isManualSlug={isManualSlug}
          onChange={(patch, manual) => {
            if (manual) setIsManualSlug(true);
            setForm((prev) => ({ ...prev, ...patch }));
          }}
        />
      </form>
    </WorkflowDialog>
  );
}
