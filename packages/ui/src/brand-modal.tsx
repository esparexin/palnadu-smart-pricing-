'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import { slugify, validateSlug, type BrandResponse } from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';
import { InlineAlert } from './inline-alert';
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

function BrandSlugControl({
  showSlugEditor,
  slugError,
  slug,
  isEditing,
  isSubmitting,
  onShowEditor,
  onHideEditor,
  onChange,
  onBlur,
}: {
  showSlugEditor: boolean;
  slugError: string | null;
  slug: string;
  isEditing: boolean;
  isSubmitting: boolean;
  onShowEditor: () => void;
  onHideEditor: () => void;
  onChange: (next: string) => void;
  onBlur: () => void;
}) {
  if (showSlugEditor || slugError) {
    return (
      <FormField
        id="brand-slug"
        label="URL Slug"
        required
        error={slugError}
        rightAction={
          !slugError && (
            <button
              type="button"
              onClick={onHideEditor}
              className="text-xs font-medium text-slate-500 hover:text-slate-700"
            >
              Hide
            </button>
          )
        }
      >
        {(controlProps) => (
          <input
            {...controlProps}
            disabled={isSubmitting}
            type="text"
            required
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={slug}
            onChange={(e) => onChange(e.target.value.toLowerCase())}
            onBlur={onBlur}
            placeholder="e.g. hikvision"
            className={fieldInputClass(Boolean(slugError), 'emerald', 'font-mono')}
          />
        )}
      </FormField>
    );
  }
  if (!isEditing) return null;
  return (
    <div className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
      <span className="truncate font-mono">URL: /{slug || 'auto-generated'}</span>
      <button
        type="button"
        onClick={onShowEditor}
        className="shrink-0 font-medium text-emerald-700 hover:text-emerald-800"
      >
        Edit URL
      </button>
    </div>
  );
}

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

        <BrandSlugControl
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
