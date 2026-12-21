'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CategoryResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { fetchAllPaginated } from '../lib/catalogue-pagination';
import { buildCategoryTreeRows } from '../lib/category-hierarchy';
import {
  filterCategoriesByTab,
  haveIdsChanged,
  toggleCategoryBranchIds,
  type CategoryViewTab,
} from './categories-screen-helpers';

export type { CategoryViewTab };

export function useCategoriesScreen(isSuperAdmin: boolean) {
  const { notify } = useNotification();
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [enabledIds, setEnabledIds] = useState<string[]>([]);
  const [savedEnabledIds, setSavedEnabledIds] = useState<string[]>([]);
  const [isConfigured, setIsConfigured] = useState(false);
  const [viewTab, setViewTab] = useState<CategoryViewTab>('active');
  const [search, setSearch] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingEnabled, setIsSavingEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [items, enabled] = await Promise.all([
        fetchAllPaginated<CategoryResponse>((offset, limit) =>
          apiClient.catalogue.listCategories({ limit, offset, status: 'all' }),
        ),
        apiClient.catalogue.getEnabledCategories(),
      ]);
      setCategories(items);
      setIsConfigured(Boolean(enabled.isConfigured));
      const initialIds = enabled.isConfigured
        ? enabled.categoryIds
        : items.filter((c) => (c.status ?? 'active') === 'active').map((c) => c.id);
      setEnabledIds(initialIds);
      setSavedEnabledIds(initialIds);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(
    () => filterCategoriesByTab(categories, viewTab),
    [categories, viewTab],
  );
  const treeRows = useMemo(
    () => buildCategoryTreeRows(filteredCategories, { search, collapsedIds }),
    [filteredCategories, search, collapsedIds],
  );
  const enabledSet = useMemo(() => new Set(enabledIds), [enabledIds]);
  const hasEnabledChanges = useMemo(
    () => haveIdsChanged(enabledIds, savedEnabledIds),
    [enabledIds, savedEnabledIds],
  );

  const toggleExpand = (id: string) =>
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const expandAll = () => setCollapsedIds(new Set());
  const collapseAll = () =>
    setCollapsedIds(
      new Set(filteredCategories.filter((c) => c.parentId === null).map((c) => c.id)),
    );

  const toggleEnableCategory = (cat: CategoryResponse) =>
    setEnabledIds((prev) => toggleCategoryBranchIds(prev, categories, cat.id));

  const saveEnabledCategories = async () => {
    setIsSavingEnabled(true);
    try {
      const res = await apiClient.catalogue.setEnabledCategories({ categoryIds: enabledIds });
      setIsConfigured(Boolean(res.isConfigured));
      setEnabledIds(res.categoryIds);
      setSavedEnabledIds(res.categoryIds);
      notify({ type: 'success', message: 'Storefront category visibility saved.' });
    } catch (err: unknown) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to save enabled categories',
      });
    } finally {
      setIsSavingEnabled(false);
    }
  };

  const setCategoryStatus = async (cat: CategoryResponse, status: 'active' | 'archived') => {
    try {
      if (cat.scope === 'global' && isSuperAdmin) {
        await apiClient.masterData.updateGlobalCategory(cat.id, { status });
      } else {
        await apiClient.catalogue.updateCategory(cat.id, { status });
      }
      notify({
        type: 'success',
        message: status === 'archived' ? `Archived "${cat.name}".` : `Restored "${cat.name}".`,
      });
      await loadCategories();
    } catch (err: unknown) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update category status',
      });
    }
  };

  return {
    categories,
    filteredCategories,
    treeRows,
    viewTab,
    setViewTab,
    search,
    setSearch,
    isLoading,
    error,
    isConfigured,
    enabledSet,
    hasEnabledChanges,
    isSavingEnabled,
    loadCategories,
    toggleExpand,
    expandAll,
    collapseAll,
    toggleEnableCategory,
    saveEnabledCategories,
    setCategoryStatus,
  };
}
