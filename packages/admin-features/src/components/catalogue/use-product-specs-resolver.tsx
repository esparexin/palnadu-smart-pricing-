'use client';

import { useEffect, useRef, useState } from 'react';
import {
  applyFieldDefaultValues,
  hasSpecValue,
  isFieldVisiblySatisfied,
  type AppliedTemplateSummary,
  type ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import {
  CAMERA_PLACEMENT_MAP,
  CONNECTIVITY_RECORDER_MAP,
  HIDDEN_QUICK_TYPE_SLUGS,
  normalizeLegacySpecs,
} from './product-specs-helpers';

export function deriveSpecDisplayGroups(
  resolvedFields: ResolvedProductFieldDto[],
  bySlug: Map<string, ResolvedProductFieldDto>,
  specifications: Record<string, unknown>,
) {
  const visibleFields = resolvedFields.filter((f) => {
    if (HIDDEN_QUICK_TYPE_SLUGS.has(f.slug)) return false;
    if (f.slug === 'recorder-type' && specifications['recorder-type'] === 'nvr') return false;
    return isFieldVisiblySatisfied(f, bySlug, specifications);
  });
  const essentialFields = visibleFields.filter((f) => f.section === 'essential');
  const additionalFields = visibleFields.filter((f) => f.section === 'additional');
  const hasAdditionalValue = additionalFields.some(
    (f) =>
      hasSpecValue(specifications[f.slug]) &&
      JSON.stringify(specifications[f.slug]) !== JSON.stringify(f.defaultValue),
  );
  const showInlineAdditional = visibleFields.length <= 12;
  const inlineFields = showInlineAdditional
    ? [...essentialFields, ...additionalFields]
    : essentialFields;
  const overflowAdditional = showInlineAdditional ? [] : additionalFields;
  return { visibleFields, essentialFields, hasAdditionalValue, inlineFields, overflowAdditional };
}

export function applyLinkedSpecUpdate(
  resolvedFields: ResolvedProductFieldDto[],
  bySlug: Map<string, ResolvedProductFieldDto>,
  specifications: Record<string, unknown>,
  slug: string,
  nextVal: unknown,
): Record<string, unknown> {
  const nextSpecs: Record<string, unknown> = { ...specifications, [slug]: nextVal };
  if (slug === 'camera-connectivity' && typeof nextVal === 'string') {
    const mappedRecorder = CONNECTIVITY_RECORDER_MAP[nextVal];
    if (mappedRecorder && bySlug.has('recorder-compatibility')) {
      nextSpecs['recorder-compatibility'] = mappedRecorder;
    }
  } else if (slug === 'camera-shape' && typeof nextVal === 'string') {
    const mappedPlacement = CAMERA_PLACEMENT_MAP[nextVal];
    if (mappedPlacement && bySlug.has('weatherproof-rating')) {
      nextSpecs['weatherproof-rating'] = mappedPlacement;
    }
  }
  return applyFieldDefaultValues(resolvedFields, nextSpecs);
}

export function useProductSpecsResolver(params: {
  selectedCategoryIds: string[];
  templateId: string | null;
  specifications: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  onFieldsLoaded?: (fields: ResolvedProductFieldDto[]) => void;
}) {
  const { selectedCategoryIds, templateId, specifications, onChange, onFieldsLoaded } = params;
  const [resolvedFields, setResolvedFields] = useState<ResolvedProductFieldDto[]>([]);
  const [appliedTemplates, setAppliedTemplates] = useState<AppliedTemplateSummary[]>([]);
  const [isResolving, setIsResolving] = useState(false);
  const specsRef = useRef(specifications);
  specsRef.current = specifications;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const categoryKey = selectedCategoryIds.join(',');

  useEffect(() => {
    let active = true;
    if (selectedCategoryIds.length === 0 && !templateId) {
      setResolvedFields([]);
      setAppliedTemplates([]);
      setIsResolving(false);
      return;
    }
    setIsResolving(true);
    void apiClient.masterData.templates
      .resolveProductForm({ categoryIds: selectedCategoryIds, templateId })
      .then((res) => {
        if (!active) return;
        setResolvedFields(res.fields);
        setAppliedTemplates(res.appliedTemplates);
      })
      .catch(() => {
        if (active) {
          setResolvedFields([]);
          setAppliedTemplates([]);
        }
      })
      .finally(() => {
        if (active) setIsResolving(false);
      });
    return () => {
      active = false;
    };
  }, [categoryKey, selectedCategoryIds, templateId]);

  useEffect(() => {
    onFieldsLoaded?.(resolvedFields);
    if (resolvedFields.length === 0) return;
    const normalized = normalizeLegacySpecs(resolvedFields, specsRef.current);
    if (normalized !== specsRef.current) onChangeRef.current(normalized);
  }, [resolvedFields, onFieldsLoaded]);

  return { resolvedFields, appliedTemplates, isResolving };
}
