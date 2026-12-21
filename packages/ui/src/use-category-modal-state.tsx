'use client';

import { useId, useRef, useState } from 'react';
import {
  slugify,
  validateSlug,
  type CategoryResponse,
  type CategoryStatus,
} from '@palnadu/contracts';
import {
  CATEGORY_FIELD_IDS,
  CATEGORY_VALIDATORS,
  hasCategoryChanged,
  initialCategoryFields,
  resolveCategoryModalTitle,
  type CategorySavePayload,
  type CategoryValues,
} from './category-modal-helpers';
import { useFormValidation } from './use-form-validation';

export function useCategoryModalState({
  category,
  defaultParentId,
  globalMode,
  onClose,
  onSuccess,
  save,
}: {
  category?: CategoryResponse | null;
  defaultParentId?: string | null;
  globalMode: boolean;
  onClose: () => void;
  onSuccess: (saved?: CategoryResponse) => void;
  save: (data: CategorySavePayload) => Promise<unknown>;
}) {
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

  return {
    formId,
    isEditing,
    isSubcategory,
    dirty,
    title,
    name,
    slug,
    parentId,
    setParentId,
    description,
    setDescription,
    imageUrl,
    setImageUrl,
    displayOrder,
    setDisplayOrder,
    status,
    setStatus,
    setIsManualSlug,
    setSlug,
    showSlugEditor,
    setShowSlugEditor,
    isSubmitting,
    validation,
    handleNameChange,
    handleSubmit,
  };
}
