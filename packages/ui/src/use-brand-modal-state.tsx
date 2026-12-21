'use client';

import { useId, useRef, useState } from 'react';
import { slugify, validateSlug, type BrandResponse } from '@palnadu/contracts';
import {
  BRAND_FIELD_IDS,
  BRAND_VALIDATORS,
  isBrandDirty,
  parseAliasesCsv,
  type BrandValues,
} from './brand-modal-helpers';
import { useFormValidation } from './use-form-validation';

export function useBrandModalState({
  brand,
  onClose,
  onSuccess,
  save,
}: {
  brand?: BrandResponse | null;
  onClose: () => void;
  onSuccess: (saved?: BrandResponse) => void;
  save: (data: { name: string; slug: string; aliases?: string[] }) => Promise<unknown>;
}) {
  const isEditing = Boolean(brand);
  const initialAliases = (brand?.aliases ?? []).join(', ');
  const [name, setName] = useState(brand?.name ?? '');
  const [slug, setSlug] = useState(brand?.slug ?? '');
  const [aliasesCsv, setAliasesCsv] = useState(initialAliases);
  const [isManualSlug, setIsManualSlug] = useState(isEditing);
  const [showSlugEditor, setShowSlugEditor] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const validation = useFormValidation<BrandValues, 'name' | 'slug'>({
    validators: BRAND_VALIDATORS,
    fieldIds: BRAND_FIELD_IDS,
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
        aliases: parseAliasesCsv(aliasesCsv),
      });
      onSuccess(saved as BrandResponse | undefined);
      onClose();
    } catch (err: unknown) {
      validation.applyServerError(err, 'Failed to save brand.');
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    formId,
    isEditing,
    dirty: isBrandDirty(brand, name, slug, aliasesCsv, initialAliases),
    name,
    slug,
    aliasesCsv,
    setAliasesCsv,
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
