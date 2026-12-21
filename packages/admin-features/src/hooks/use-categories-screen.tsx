'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CategoryResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { fetchAllPaginated } from '../lib/catalogue-pagination';
import { buildCategoryTreeRows } from '../lib/category-hierarchy';

export type CategoryViewTab = 'active' | 'global' | 'archived';

function collectDescendantIds(categories: readonly CategoryResponse[], rootId: string): string[] {
  const byParent = new Map<string, string[]>();
  for (const c of categories) {
    if (!c.parentId) continue;
    const list = byParent.get(c.parentId) ?? [];
    list.push(c.id);
    byParent.set(c.parentId, list);
  }
  const result = [rootId];
  const queue = [rootId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const childId of byParent.get(curr) ?? []) {
      if (!result.includes(childId)) {
        result.push(childId);
        queue.push(childId);
      }
    }
  }
  return result;
}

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

  const filteredCategories = useMemo(() => {
    if (viewTab === 'archived') {
      return categories.filter((c) => c.status === 'archived');
    }
    if (viewTab === 'global') {
      return categories.filter((c) => c.scope === 'global' && (c.status ?? 'active') === 'active');
    }
    return categories.filter((c) => (c.status ?? 'active') === 'active');
  }, [categories, viewTab]);

  const treeRows = useMemo(
    () => buildCategoryTreeRows(filteredCategories, { search, collapsedIds }),
    [filteredCategories, search, collapsedIds],
  );

  const enabledSet = useMemo(() => new Set(enabledIds), [enabledIds]);
  const hasEnabledChanges = useMemo(() => {
    if (enabledIds.length !== savedEnabledIds.length) return true;
    const saved = new Set(savedEnabledIds);
    return enabledIds.some((id) => !saved.has(id));
  }, [enabledIds, savedEnabledIds]);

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

  const toggleEnableCategory = (cat: CategoryResponse) => {
    const branchIds = collectDescendantIds(
      categories.filter((c) => (c.status ?? 'active') === 'active'),
      cat.id,
    );
    setEnabledIds((prev) => {
      const next = new Set(prev);
      const currentlyEnabled = next.has(cat.id);
      for (const id of branchIds) {
        if (currentlyEnabled) next.delete(id);
        else next.add(id);
      }
      return Array.from(next);
    });
  };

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
