'use client';

import { useEffect, useState } from 'react';
import type {
  CategoryAttributeDto,
  CategoryResponse,
  MasterAttributeDto,
  MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { fetchAllPaginated } from '../../lib/catalogue-pagination';
import {
  getCategoryAncestorChain,
  getInheritedParentAttributes,
  type InheritedAttributeEntry,
} from '../../lib/category-hierarchy';
import { mappedAttributesSignature, type MappedAttributeState } from './category-attribute-rows';

export function useCategoryAttributesState(
  category: CategoryResponse | null,
  categories: CategoryResponse[],
  onClose: () => void,
  isSuperAdmin = false,
) {
  const { notify } = useNotification();
  const [attributes, setAttributes] = useState<MasterAttributeDto[]>([]);
  const [units, setUnits] = useState<MasterUnitDto[]>([]);
  const [mapped, setMapped] = useState<Map<string, MappedAttributeState>>(new Map());
  const [inherited, setInherited] = useState<InheritedAttributeEntry[]>([]);
  const [initialSignature, setInitialSignature] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!category) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const ancestors = getCategoryAncestorChain(category.id, categories).slice(0, -1);
        const [allAttrs, unitsRes, catRes, ...ancestorRes] = await Promise.all([
          fetchAllPaginated<MasterAttributeDto>((offset, limit) =>
            apiClient.masterData.listAttributes({ limit, offset }),
          ),
          apiClient.masterData.listUnits({ limit: 100 }),
          apiClient.masterData.getCategoryAttributes(category.id),
          ...ancestors.map(async (anc) => ({
            id: anc.id,
            res: await apiClient.masterData.getCategoryAttributes(anc.id),
          })),
        ]);
        if (!active) return;
        setAttributes(allAttrs);
        setUnits(unitsRes.items);
        const next = new Map<string, MappedAttributeState>();
        for (const item of catRes.items) {
          next.set(item.attributeId, { selected: true, isRequired: item.isRequired });
        }
        setMapped(next);
        setInitialSignature(mappedAttributesSignature(next));

        const ancestorMap = new Map<string, CategoryAttributeDto[]>();
        for (const row of ancestorRes) ancestorMap.set(row.id, row.res.items);
        setInherited(getInheritedParentAttributes(category, categories, ancestorMap));
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load fields');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [category, categories]);

  const handleSave = async () => {
    if (!category) return;
    setSaving(true);
    setError(null);
    try {
      const items = attributes
        .filter((a) => mapped.get(a.id)?.selected)
        .map((a, idx) => ({
          attributeId: a.id,
          isRequired: Boolean(mapped.get(a.id)?.isRequired),
          sortOrder: idx,
        }));
      if (isSuperAdmin && category.scope === 'global') {
        await apiClient.masterData.setGlobalCategoryAttributes(category.id, items);
      } else {
        await apiClient.masterData.setCategoryAttributes(category.id, items);
      }
      notify({ type: 'success', message: `Saved fields for ${category.name}.` });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save fields');
    } finally {
      setSaving(false);
    }
  };

  const selectAttr = (id: string) =>
    setMapped((prev) =>
      prev.get(id)?.selected ? prev : new Map(prev).set(id, { selected: true, isRequired: false }),
    );
  const toggleAttr = (id: string) =>
    setMapped((prev) => {
      const next = new Map(prev);
      if (next.get(id)?.selected) next.delete(id);
      else next.set(id, { selected: true, isRequired: false });
      return next;
    });
  const toggleRequired = (id: string) =>
    setMapped((prev) => {
      const next = new Map(prev);
      const curr = next.get(id);
      if (curr) next.set(id, { selected: true, isRequired: !curr.isRequired });
      return next;
    });

  return {
    attributes,
    setAttributes,
    units,
    mapped,
    selectAttr,
    toggleAttr,
    toggleRequired,
    inherited,
    initialSignature,
    loading,
    saving,
    error,
    setError,
    handleSave,
  };
}
