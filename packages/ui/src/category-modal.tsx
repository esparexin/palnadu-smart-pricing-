'use client';

import React, { useId, useMemo, useRef, useState } from 'react';
import { slugify, validateSlug, type CategoryResponse } from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';
import { InlineAlert } from './inline-alert';
import { useFormValidation } from './use-form-validation';
import { DialogFooterActions, WorkflowDialog } from './workflow-dialog';

export interface CategoryModalProps {
  save: (data: { name: string; slug: string; parentId?: string | null }) => Promise<unknown>;
  category?: CategoryResponse | null;
  defaultParentId?: string | null;
  categories: CategoryResponse[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (saved?: CategoryResponse) => void;
}

type CategoryValues = { name: string; slug: string };
const FIELD_IDS = { name: 'cat-name', slug: 'cat-slug' } as const;

function initialFields(category: CategoryModalProps['category'], defaultParentId?: string | null) {
  return {
    name: category?.name ?? '',
    slug: category?.slug ?? '',
    parentId: category?.parentId ?? defaultParentId ?? '',
  };
}

function CategorySlugControl({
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
        id="cat-slug"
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
            placeholder="e.g. surveillance-cameras"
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

export function CategoryModal({
  category,
  defaultParentId,
  categories,
  isOpen,
  onClose,
  onSuccess,
  save,
}: CategoryModalProps) {
  const initial = initialFields(category, defaultParentId);
  const isEditing = Boolean(category);
  const isSubcategory = Boolean(initial.parentId) && !isEditing;
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [parentId, setParentId] = useState<string>(initial.parentId);
  const [isManualSlug, setIsManualSlug] = useState(isEditing);
  const [showSlugEditor, setShowSlugEditor] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validators = useMemo(
    () => ({
      name: (v: CategoryValues) => (v.name.trim() ? null : 'Category name is required.'),
      slug: (v: CategoryValues) => validateSlug(v.slug),
    }),
    [],
  );

  const validation = useFormValidation<CategoryValues, 'name' | 'slug'>({
    validators,
    fieldIds: FIELD_IDS,
  });

  const submitting = useRef(false);
  const formId = useId();
  if (!isOpen) return null;

  const validParentOptions = categories.filter((c) => !category || c.id !== category.id);
  const parentNameMap = new Map(categories.map((c) => [c.id, c.name]));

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
      const selectedParent = parentId.trim() ? parentId : null;
      const saved = await save({
        name: name.trim(),
        slug: normalizedSlug,
        parentId: selectedParent,
      });
      onSuccess(saved as CategoryResponse | undefined);
      onClose();
    } catch (err: unknown) {
      validation.applyServerError(err, 'Failed to save category.');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  const title = isEditing ? 'Edit Category' : isSubcategory ? 'Add Subcategory' : 'Add Category';

  return (
    <WorkflowDialog
      size="sm"
      title={title}
      onClose={onClose}
      dirty={name !== initial.name || slug !== initial.slug || parentId !== initial.parentId}
      busy={isSubmitting}
      footer={
        <DialogFooterActions
          formId={formId}
          busy={isSubmitting}
          submitLabel={isEditing ? 'Save Changes' : 'Create Category'}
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

        <FormField
          id="cat-name"
          label={isSubcategory ? 'Subcategory Name' : 'Category Name'}
          required
          error={validation.getError('name')}
        >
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
              placeholder={isSubcategory ? 'e.g. Dome Cameras' : 'e.g. Surveillance Cameras'}
              className={fieldInputClass(Boolean(validation.getError('name')))}
            />
          )}
        </FormField>

        <FormField id="cat-parent" label="Parent Category (optional)">
          {(controlProps) => (
            <select
              {...controlProps}
              disabled={isSubmitting}
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className={fieldInputClass(false)}
            >
              <option value="">Top-Level Category</option>
              {validParentOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.parentId && parentNameMap.has(c.parentId)
                    ? `${parentNameMap.get(c.parentId)} › ${c.name}`
                    : c.name}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <CategorySlugControl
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
