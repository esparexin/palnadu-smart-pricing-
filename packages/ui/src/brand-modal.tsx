'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import { slugify, type BrandResponse } from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';
import { InlineAlert } from './inline-alert';
import { useFormValidation } from './use-form-validation';
import { WorkflowDialog } from './workflow-dialog';

export interface BrandModalProps {
  save: (data: { name: string; slug: string; parentId?: string | null }) => Promise<unknown>;
  brand?: BrandResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (saved?: BrandResponse) => void;
}

type BrandValues = { name: string; slug: string };
const FIELD_IDS = { name: 'brand-name', slug: 'brand-slug' } as const;

export function BrandModal({ brand, isOpen, onClose, onSuccess, save }: BrandModalProps) {
  const isEditing = Boolean(brand);
  const [name, setName] = useState(brand?.name ?? '');
  const [slug, setSlug] = useState(brand?.slug ?? '');
  const [isManualSlug, setIsManualSlug] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validators = useMemo(
    () => ({
      name: (v: BrandValues) => (v.name.trim() ? null : 'Brand name is required.'),
      slug: (v: BrandValues) =>
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.slug.trim())
          ? null
          : 'Slug must use lowercase letters, numbers, and hyphens.',
    }),
    [],
  );

  const validation = useFormValidation<BrandValues, 'name' | 'slug'>({
    validators,
    fieldIds: FIELD_IDS,
  });

  const submitting = useRef(false);
  const formId = useId();
  if (!isOpen) return null;

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const nextSlug = isManualSlug ? slug : slugify(val);
    setName(val);
    if (!isManualSlug) {
      setSlug(nextSlug);
      validation.onFieldChange('slug', { name: val, slug: nextSlug });
    }
    validation.onFieldChange('name', { name: val, slug: nextSlug });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    if (!validation.validateForm({ name, slug })) return;

    submitting.current = true;
    setIsSubmitting(true);
    try {
      const saved = await save({ name: name.trim(), slug: slug.trim() });
      onSuccess(saved as BrandResponse | undefined);
      onClose();
    } catch (err: unknown) {
      validation.applyServerError(err, 'Failed to save brand.');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <WorkflowDialog
      title={isEditing ? 'Edit Brand' : 'Add Brand'}
      onClose={onClose}
      dirty={name !== (brand?.name ?? '') || slug !== (brand?.slug ?? '')}
      busy={isSubmitting}
      footer={
        <div className="flex justify-end">
          <button
            type="submit"
            form={formId}
            disabled={isSubmitting}
            className="touch-target rounded-md bg-emerald-600 px-4 py-2 font-medium text-sm text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Brand'}
          </button>
        </div>
      }
    >
      {validation.formError && (
        <InlineAlert
          tone="error"
          message={validation.formError}
          onDismiss={() => validation.setFormError(null)}
          className="mt-4"
        />
      )}

      <form id={formId} onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        <FormField id="brand-name" label="Brand Name" required error={validation.getError('name')}>
          {(controlProps) => (
            <input
              {...controlProps}
              disabled={isSubmitting}
              type="text"
              required
              value={name}
              onChange={handleNameChange}
              onBlur={() => validation.onFieldBlur('name', { name, slug })}
              placeholder="e.g. Hikvision"
              className={fieldInputClass(Boolean(validation.getError('name')))}
            />
          )}
        </FormField>

        <FormField
          id="brand-slug"
          label="Slug (URL Identifier)"
          required
          error={validation.getError('slug')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              disabled={isSubmitting}
              type="text"
              required
              value={slug}
              onChange={(e) => {
                const nextSlug = slugify(e.target.value);
                setIsManualSlug(true);
                setSlug(nextSlug);
                validation.onFieldChange('slug', { name, slug: nextSlug });
              }}
              onBlur={() => validation.onFieldBlur('slug', { name, slug })}
              placeholder="e.g. hikvision"
              className={fieldInputClass(
                Boolean(validation.getError('slug')),
                'emerald',
                'font-mono',
              )}
            />
          )}
        </FormField>
      </form>
    </WorkflowDialog>
  );
}
