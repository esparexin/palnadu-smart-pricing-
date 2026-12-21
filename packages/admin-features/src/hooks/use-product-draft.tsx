'use client';

import { useEffect, useState } from 'react';
import { slugify } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { buildDuplicateDraft, type ProductFormDraft } from '../lib/dynamic-specs';

export function emptyProductDraft(): ProductFormDraft {
  return {
    name: '',
    slug: '',
    isManualSlug: false,
    productRole: 'main_product',
    model: '',
    modelId: '',
    mpn: '',
    barcode: '',
    gtin: '',
    unit: 'piece',
    unitId: '',
    brandId: '',
    templateId: null,
    selectedCategoryIds: [],
    compatibleModelIds: [],
    description: '',
    specifications: {},
    variants: [],
    pricing: {
      mrpRupees: '',
      offerPriceRupees: '',
      discountType: 'none',
      discountValueInput: '0',
    },
  };
}

export function useProductDraft(
  initialDraft?: ProductFormDraft | null,
  duplicateFromId?: string | null,
) {
  const [draft, setDraft] = useState<ProductFormDraft>(() => initialDraft ?? emptyProductDraft());

  useEffect(() => {
    if (!duplicateFromId || initialDraft) return;
    void apiClient.catalogue
      .getProduct(duplicateFromId)
      .then((src) => setDraft(buildDuplicateDraft(src)));
  }, [duplicateFromId, initialDraft]);

  const setField = <K extends keyof ProductFormDraft>(key: K, value: ProductFormDraft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const updateName = (name: string) =>
    setDraft((prev) => ({ ...prev, name, slug: prev.isManualSlug ? prev.slug : slugify(name) }));

  const updateSlug = (raw: string) =>
    setDraft((prev) => ({ ...prev, isManualSlug: raw.trim().length > 0, slug: slugify(raw) }));

  const toggleCategory = (id: string) =>
    setDraft((prev) => ({
      ...prev,
      selectedCategoryIds: prev.selectedCategoryIds.includes(id)
        ? prev.selectedCategoryIds.filter((c) => c !== id)
        : [...prev.selectedCategoryIds, id],
    }));

  const toggleCompatibleModel = (id: string) =>
    setDraft((prev) => ({
      ...prev,
      compatibleModelIds: prev.compatibleModelIds.includes(id)
        ? prev.compatibleModelIds.filter((m) => m !== id)
        : [...prev.compatibleModelIds, id],
    }));

  return {
    draft,
    setDraft,
    setField,
    updateName,
    updateSlug,
    toggleCategory,
    toggleCompatibleModel,
  };
}
