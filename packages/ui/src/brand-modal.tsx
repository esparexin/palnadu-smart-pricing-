'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import { slugify, validateSlug, type BrandResponse } from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';
import { InlineAlert } from './inline-alert';
import { SlugEditorControl } from './slug-editor-control';
import { useFormValidation } from './use-form-validation';
import { DialogFooterActions, WorkflowDialog } from './workflow-dialog';

export interface BrandModalProps {
  save: (data: { name: string; slug: string }) => Promise<unknown>;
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
  const [showSlugEditor, setShowSlugEditor] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validators = useMemo(
    () => ({
      name: (v: BrandValues) => (v.name.trim() ? null : 'Brand name is required.'),
      slug: (v: BrandValues) => validateSlug(v.slug),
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
    const normalizedSlug = isManualSlug ? slugify(slug) : slugify(name);
    if (!isManualSlug) setSlug(normalizedSlug);

    if (!validation.validateForm({ name, slug: normalizedSlug })) {
      if (validateSlug(normalizedSlug)) setShowSlugEditor(true);
      return;
    }

    submitting.current = true;
    setIsSubmitting(true);
    try {
      const saved = await save({ name: name.trim(), slug: normalizedSlug });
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
      size="sm"
      title={isEditing ? 'Edit Brand' : 'Add Brand'}
      onClose={onClose}
      dirty={name !== (brand?.name ?? '') || slug !== (brand?.slug ?? '')}
      busy={isSubmitting}
      footer={
        <DialogFooterActions
          formId={formId}
          busy={isSubmitting}
          submitLabel={isEditing ? 'Save Changes' : 'Create Brand'}
          onCancel={onClose}
        />
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        {validation.formError && (
          <InlineAlert
            tone="error"
            message={validation.formError}
            onDismiss={() => validation.setFormError(null)}
          />
        )}

        <FormField id="brand-name" label="Brand Name" required error={validation.getError('name')}>
          {(controlProps) => (
            <input
              {...controlProps}
              autoFocus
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

        <SlugEditorControl
          id="brand-slug"
          placeholder="e.g. hikvision"
          showSlugEditor={showSlugEditor}
          slugError={validation.getError('slug')}
          slug={slug}
          isEditing={isEditing}
          isSubmitting={isSubmitting}
          onShowEditor={() => setShowSlugEditor(true)}
          onHideEditor={() => setShowSlugEditor(false)}
          onChange={(next) => {
            setIsManualSlug(true);
            setSlug(next);
            validation.onFieldChange('slug', { name, slug: next });
          }}
          onBlur={() => {
            const normalized = slugify(slug);
            setSlug(normalized);
            validation.onFieldBlur('slug', { name, slug: normalized });
          }}
        />
      </form>
    </WorkflowDialog>
  );
}
