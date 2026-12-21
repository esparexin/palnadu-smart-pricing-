'use client';

import React from 'react';
import { slugify, type BrandResponse } from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';
import { InlineAlert } from './inline-alert';
import { SlugEditorControl } from './slug-editor-control';
import { useBrandModalState } from './use-brand-modal-state';
import { DialogFooterActions, WorkflowDialog } from './workflow-dialog';

export interface BrandModalProps {
  save: (data: { name: string; slug: string; aliases?: string[] }) => Promise<unknown>;
  brand?: BrandResponse | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (saved?: BrandResponse) => void;
}

export function BrandModal({ brand, isOpen, onClose, onSuccess, save }: BrandModalProps) {
  const s = useBrandModalState({ brand, onClose, onSuccess, save });
  if (!isOpen) return null;

  return (
    <WorkflowDialog
      size="sm"
      title={s.isEditing ? 'Edit Brand' : 'Add Brand'}
      onClose={onClose}
      dirty={s.dirty}
      busy={s.isSubmitting}
      footer={
        <DialogFooterActions
          formId={s.formId}
          busy={s.isSubmitting}
          submitLabel={s.isEditing ? 'Save Changes' : 'Create Brand'}
          onCancel={onClose}
        />
      }
    >
      <form id={s.formId} onSubmit={s.handleSubmit} noValidate className="space-y-4">
        {s.validation.formError && (
          <InlineAlert
            tone="error"
            message={s.validation.formError}
            onDismiss={() => s.validation.setFormError(null)}
          />
        )}
        <FormField
          id="brand-name"
          label="Brand Name"
          required
          error={s.validation.getError('name')}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              autoFocus
              disabled={s.isSubmitting}
              type="text"
              required
              value={s.name}
              onChange={s.handleNameChange}
              onBlur={() => s.validation.onFieldBlur('name', { name: s.name, slug: s.slug })}
              placeholder="e.g. Hikvision"
              className={fieldInputClass(Boolean(s.validation.getError('name')))}
            />
          )}
        </FormField>
        <FormField id="brand-aliases" label="Brand Aliases (comma separated, optional)">
          {(controlProps) => (
            <input
              {...controlProps}
              disabled={s.isSubmitting}
              type="text"
              value={s.aliasesCsv}
              onChange={(e) => s.setAliasesCsv(e.target.value)}
              placeholder="e.g. Hik, Hikvision Digital"
              className={fieldInputClass(false)}
            />
          )}
        </FormField>
        <SlugEditorControl
          id="brand-slug"
          placeholder="e.g. hikvision"
          showSlugEditor={s.showSlugEditor}
          slugError={s.validation.getError('slug')}
          slug={s.slug}
          isEditing={s.isEditing}
          isSubmitting={s.isSubmitting}
          onShowEditor={() => s.setShowSlugEditor(true)}
          onHideEditor={() => s.setShowSlugEditor(false)}
          onChange={(next) => {
            s.setIsManualSlug(true);
            s.setSlug(next);
            s.validation.onFieldChange('slug', { name: s.name, slug: next });
          }}
          onBlur={() => {
            const normalized = slugify(s.slug);
            s.setSlug(normalized);
            s.validation.onFieldBlur('slug', { name: s.name, slug: normalized });
          }}
        />
      </form>
    </WorkflowDialog>
  );
}
