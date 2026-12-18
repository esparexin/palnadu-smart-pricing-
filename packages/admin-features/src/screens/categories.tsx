'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { PERMISSION_GROUPS, type CategoryResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { EmptyState } from '@palnadu/ui/empty-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../context/auth-context';
import { CategoryModal } from '../components/catalogue/category-modal';
import { CategoryAttributesModal } from '../components/catalogue/category-attributes-modal';
import { buildCategoryTreeRows, type CategoryTreeRow } from '../lib/category-hierarchy';
import { fetchAllPaginated } from '../lib/catalogue-pagination';

interface CategoryRowActions {
  canManage: boolean;
  onSubcategory: (cat: CategoryResponse) => void;
  onFields: (cat: CategoryResponse) => void;
  onEdit: (cat: CategoryResponse) => void;
  onDelete: (cat: CategoryResponse) => void;
}

function CategoryMobileCard({
  row: { category: c, depth, parentName },
  canManage,
  onSubcategory,
  onFields,
  onEdit,
  onDelete,
}: { row: CategoryTreeRow } & CategoryRowActions) {
  const isEditable = canManage && c.scope !== 'global';
  return (
    <div
      style={depth > 0 ? { marginLeft: `${Math.min(depth, 3) * 14}px` } : undefined}
      className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {isEditable ? (
            <button
              type="button"
              onClick={() => onEdit(c)}
              className="break-words text-left font-semibold text-sm text-slate-900 hover:text-emerald-700"
            >
              {depth > 0 ? '↳ ' : ''}
              {c.name}
            </button>
          ) : (
            <div className="break-words font-semibold text-sm text-slate-900">
              {depth > 0 ? '↳ ' : ''}
              {c.name}
            </div>
          )}
          {parentName && <div className="text-xs text-slate-500">Under {parentName}</div>}
        </div>
        {c.scope === 'global' && (
          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
            Global
          </span>
        )}
      </div>
      {canManage && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2 text-xs">
          <button
            type="button"
            onClick={() => onSubcategory(c)}
            className="touch-target rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            + Subcategory
          </button>
          {isEditable && (
            <>
              <button
                type="button"
                onClick={() => onFields(c)}
                className="touch-target rounded-md border border-emerald-200 px-2.5 py-1 font-medium text-emerald-700 hover:bg-emerald-50"
              >
                Fields
              </button>
              <button
                type="button"
                onClick={() => onEdit(c)}
                className="touch-target rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDelete(c)}
                className="touch-target rounded-md border border-red-200 px-2.5 py-1 font-medium text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function CategoryTableRow({
  row: { category: c, depth, parentName },
  canManage,
  onSubcategory,
  onFields,
  onEdit,
  onDelete,
}: { row: CategoryTreeRow } & CategoryRowActions) {
  const isEditable = canManage && c.scope !== 'global';
  return (
    <tr className="transition hover:bg-slate-50/70">
      <td className="px-5 py-3">
        <div
          style={depth > 0 ? { paddingLeft: `${Math.min(depth, 4) * 20}px` } : undefined}
          className="flex items-center gap-2"
        >
          {depth > 0 && (
            <span className="text-slate-400" aria-hidden="true">
              ↳
            </span>
          )}
          {isEditable ? (
            <button
              type="button"
              onClick={() => onEdit(c)}
              className="text-left font-semibold text-slate-900 hover:text-emerald-700 focus-visible:underline"
            >
              {c.name}
            </button>
          ) : (
            <span className="font-semibold text-slate-900">{c.name}</span>
          )}
          {depth === 0 && parentName && (
            <span className="text-xs text-slate-500">({parentName})</span>
          )}
          {c.scope === 'global' && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
              Global
            </span>
          )}
        </div>
      </td>
      <td className="break-all px-5 py-3 font-mono text-xs text-slate-500">{c.slug}</td>
      <td className="px-5 py-3 text-right">
        {canManage && (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSubcategory(c)}
              className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              + Subcategory
            </button>
            {isEditable && (
              <>
                <button
                  type="button"
                  onClick={() => onFields(c)}
                  className="touch-target rounded px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Fields
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(c)}
                  className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(c)}
                  className="touch-target rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}

function CategoriesContent({
  isLoading,
  error,
  treeRows,
  search,
  canManage,
  rowActions,
  onRetry,
  onAddRoot,
}: {
  isLoading: boolean;
  error: string | null;
  treeRows: CategoryTreeRow[];
  search: string;
  canManage: boolean;
  rowActions: CategoryRowActions;
  onRetry: () => void;
  onAddRoot: () => void;
}) {
  if (isLoading) return <LoadingState label="Loading categories..." />;
  if (error)
    return <ErrorState title="Could not load categories" message={error} retry={onRetry} />;
  if (treeRows.length === 0) {
    return (
      <EmptyState
        title="No categories found"
        description={
          search
            ? 'No categories matched your search criteria.'
            : 'Create categories to organize products and category-specific fields.'
        }
        action={canManage ? { label: '+ Create First Category', onClick: onAddRoot } : undefined}
      />
    );
  }
  return (
    <>
      <div className="space-y-2.5 md:hidden">
        {treeRows.map((row) => (
          <CategoryMobileCard key={row.category.id} row={row} {...rowActions} />
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-xs text-slate-600">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Category
                </th>
                <th scope="col" className="px-5 py-3">
                  Slug
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {treeRows.map((row) => (
                <CategoryTableRow key={row.category.id} row={row} {...rowActions} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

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
        apiClient.catalogue.listCategories({
          q: search.trim() || undefined,
          limit,
          offset,
        }),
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
