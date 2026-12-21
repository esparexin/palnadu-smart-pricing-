'use client';

import React, { useId, useRef, useState } from 'react';
import {
  slugify,
  validateSlug,
  type CategoryResponse,
  type CategoryStatus,
} from '@palnadu/contracts';
import { CategoryMetadataFields } from './category-metadata-fields';
import {
  CATEGORY_FIELD_IDS,
  CATEGORY_VALIDATORS,
  CategoryFormFields,
  initialCategoryFields,
  resolveCategoryModalTitle,
  type CategoryValues,
} from './category-modal-fields';
import { InlineAlert } from './inline-alert';
import { useFormValidation } from './use-form-validation';
import { DialogFooterActions, WorkflowDialog } from './workflow-dialog';

export interface CategorySavePayload {
  name: string;
  slug: string;
  parentId?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  displayOrder?: number;
  status?: CategoryStatus;
}

export interface CategoryModalProps {
  save: (data: CategorySavePayload) => Promise<unknown>;
  uploadImage?: (file: File) => Promise<string>;
  category?: CategoryResponse | null;
  defaultParentId?: string | null;
  globalMode?: boolean;
  categories: CategoryResponse[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (saved?: CategoryResponse) => void;
}

function hasCategoryChanged(
  initial: ReturnType<typeof initialCategoryFields>,
  current: ReturnType<typeof initialCategoryFields>,
): boolean {
  return (Object.keys(initial) as Array<keyof ReturnType<typeof initialCategoryFields>>).some(
    (key) => initial[key] !== current[key],
  );
}

export function CategoryModal({
  category,
  defaultParentId,
  globalMode = false,
  categories,
  isOpen,
  onClose,
  onSuccess,
  save,
  uploadImage,
}: CategoryModalProps) {
  const initial = initialCategoryFields(category, defaultParentId);
  const isEditing = Boolean(category);
  const isSubcategory = Boolean(initial.parentId) && !isEditing;
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [parentId, setParentId] = useState<string>(initial.parentId);
  const [description, setDescription] = useState(initial.description);
  const [imageUrl, setImageUrl] = useState(initial.imageUrl);
  const [displayOrder, setDisplayOrder] = useState(initial.displayOrder);
  const [status, setStatus] = useState<CategoryStatus>(initial.status);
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
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
        displayOrder,
        ...(isEditing ? { status } : {}),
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

  const dirty = hasCategoryChanged(initial, {
    name,
    slug,
    parentId,
    description,
    imageUrl,
    displayOrder,
    status,
  });
  const title = resolveCategoryModalTitle({
    isEditing,
    isSubcategory,
    globalMode,
    categoryScope: category?.scope,
  });

  return (
    <WorkflowDialog
      size="md"
      title={title}
      onClose={onClose}
      dirty={dirty}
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
          globalParentOnly={globalMode || category?.scope === 'global'}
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
        <CategoryMetadataFields
          isEditing={isEditing}
          isSubmitting={isSubmitting}
          description={description}
          imageUrl={imageUrl}
          displayOrder={displayOrder}
          status={status}
          uploadImage={uploadImage}
          onDescriptionChange={setDescription}
          onImageUrlChange={setImageUrl}
          onDisplayOrderChange={setDisplayOrder}
          onStatusChange={setStatus}
          onUploadError={(msg) => validation.setFormError(msg)}
        />
      </form>
    </WorkflowDialog>
  );
}
