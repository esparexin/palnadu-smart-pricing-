'use client';

import React, { useId, useRef, useState } from 'react';
import { slugify, validateSlug, type CategoryResponse } from '@palnadu/contracts';
import {
  CATEGORY_FIELD_IDS,
  CATEGORY_VALIDATORS,
  CategoryFormFields,
  initialCategoryFields,
  type CategoryValues,
} from './category-modal-fields';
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

export function CategoryModal({
  category,
  defaultParentId,
  categories,
  isOpen,
  onClose,
  onSuccess,
  save,
}: CategoryModalProps) {
  const initial = initialCategoryFields(category, defaultParentId);
  const isEditing = Boolean(category);
  const isSubcategory = Boolean(initial.parentId) && !isEditing;
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [parentId, setParentId] = useState<string>(initial.parentId);
  const [isManualSlug, setIsManualSlug] = useState(isEditing);
  const [showSlugEditor, setShowSlugEditor] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validation = useFormValidation<CategoryValues, 'name' | 'slug'>({
    validators: CATEGORY_VALIDATORS,
    fieldIds: CATEGORY_FIELD_IDS,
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
      const saved = await save({
        name: name.trim(),
        slug: normalizedSlug,
        parentId: parentId.trim() || null,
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

  return (
    <WorkflowDialog
      size="sm"
      title={isEditing ? 'Edit Category' : isSubcategory ? 'Add Subcategory' : 'Add Category'}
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

        <CategoryFormFields
          isSubcategory={isSubcategory}
          isEditing={isEditing}
          isSubmitting={isSubmitting}
          name={name}
          slug={slug}
          parentId={parentId}
          showSlugEditor={showSlugEditor}
          nameError={validation.getError('name')}
          slugError={validation.getError('slug')}
          categories={categories}
          editingCategoryId={category?.id}
          onNameChange={handleNameChange}
          onNameBlur={() => validation.onFieldBlur('name', { name, slug })}
          onParentChange={setParentId}
          onShowSlugEditor={() => setShowSlugEditor(true)}
          onHideSlugEditor={() => setShowSlugEditor(false)}
          onSlugChange={(next) => {
            setIsManualSlug(true);
            setSlug(next);
            validation.onFieldChange('slug', { name, slug: next });
          }}
          onSlugBlur={(normalized) => {
            setSlug(normalized);
            validation.onFieldBlur('slug', { name, slug: normalized });
          }}
        />
      </form>
    </WorkflowDialog>
  );
}
