'use client';

import React, { useId, useRef, useState } from 'react';
import { isReservedShopSlug, type ShopWithMembership } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { submitShopMutation, toInitialShopState } from './shop-form-helpers';
import { ShopFormFields, type ShopFormState } from './shop-form-fields';

export interface ShopFormModalProps {
  shop?: ShopWithMembership | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function ShopFormModal({ shop, onClose, onSuccess }: ShopFormModalProps) {
  const isEditing = Boolean(shop);
  const initial = toInitialShopState(shop);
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
      await submitShopMutation(shop, form, idempotencyKey.current);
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
