'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PERMISSION_GROUPS, type CategoryResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { CategoriesContent } from '../components/catalogue/categories-list-view';
import { CategoryAttributesModal } from '../components/catalogue/category-attributes-modal';
import type { CategoryRowActions } from '../components/catalogue/category-list-items';
import { CategoryModal } from '../components/catalogue/category-modal';
import { useAuth } from '../context/auth-context';
import { fetchAllPaginated } from '../lib/catalogue-pagination';
import { buildCategoryTreeRows } from '../lib/category-hierarchy';

export default function CategoriesPage() {
  const { hasAnyPermission } = useAuth();
  const canManage = hasAnyPermission(PERMISSION_GROUPS.CATALOGUE_MANAGE);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryResponse | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);
  const [fieldsCategory, setFieldsCategory] = useState<CategoryResponse | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CategoryResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify } = useNotification();

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await fetchAllPaginated<CategoryResponse>((offset, limit) =>
        apiClient.catalogue.listCategories({ q: search.trim() || undefined, limit, offset }),
      );
      setCategories(items);
      setTotal(items.length);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load categories');
    } finally {
      setIsLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await apiClient.catalogue.deleteCategory(pendingDelete.id);
      setPendingDelete(null);
      loadCategories();
    } catch (err: unknown) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete category',
      });
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const openCreateCategory = (parentId: string | null = null) => {
    setSelectedCategory(null);
    setDefaultParentId(parentId);
    setModalOpen(true);
  };

  const openEditCategory = (cat: CategoryResponse) => {
    setSelectedCategory(cat);
    setDefaultParentId(null);
    setModalOpen(true);
  };

  const treeRows = buildCategoryTreeRows(categories);
  const hasOverlay = modalOpen || Boolean(fieldsCategory) || Boolean(pendingDelete);
  const showMobileBar = canManage && !hasOverlay && !isLoading && !error && treeRows.length > 0;
  const rowActions: CategoryRowActions = {
    canManage,
    onSubcategory: (cat) => openCreateCategory(cat.id),
    onFields: setFieldsCategory,
    onEdit: openEditCategory,
    onDelete: setPendingDelete,
  };

  return (
    <div
      className={`space-y-4 ${showMobileBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl text-slate-900 tracking-tight">Categories</h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Categories, subcategories, and reusable field mappings ({total}).
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/master-data"
              className="touch-target inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Form Templates
            </Link>
            <button
              type="button"
              onClick={() => openCreateCategory(null)}
              className="hidden touch-target items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 font-medium text-sm text-white hover:bg-emerald-700 md:inline-flex"
            >
              + Add Category
            </button>
          </div>
        )}
      </div>

      <div>
        <label htmlFor="cat-search" className="sr-only">
          Search categories
        </label>
        <input
          id="cat-search"
          type="search"
          placeholder="Search categories or subcategories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="touch-target w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none sm:max-w-sm"
        />
      </div>

      <CategoriesContent
        isLoading={isLoading}
        error={error}
        treeRows={treeRows}
        search={search}
        canManage={canManage}
        rowActions={rowActions}
        onRetry={loadCategories}
        onAddRoot={() => openCreateCategory(null)}
      />

      <MobileActionBar ariaLabel="Category actions" visible={showMobileBar}>
        <button
          type="button"
          onClick={() => openCreateCategory(null)}
          className="touch-target flex w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-700"
        >
          + Add Category
        </button>
      </MobileActionBar>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title="Delete Category"
        message={
          pendingDelete ? `Are you sure you want to delete category "${pendingDelete.name}"?` : ''
        }
        confirmLabel="Delete Category"
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />

      <CategoryModal
        category={selectedCategory}
        defaultParentId={defaultParentId}
        categories={categories}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={loadCategories}
      />

      <CategoryAttributesModal
        category={fieldsCategory}
        categories={categories}
        onClose={() => setFieldsCategory(null)}
      />
    </div>
  );
}
