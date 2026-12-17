'use client';

import React, { useCallback, useEffect, useState } from 'react';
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

function CategoriesFeedbackState({
  isLoading,
  error,
  hasCategories,
  search,
  onRetry,
  onCreate,
}: {
  isLoading: boolean;
  error: string | null;
  hasCategories: boolean;
  search: string;
  onRetry: () => void;
  onCreate?: () => void;
}) {
  if (isLoading) return <LoadingState label="Loading taxonomies..." />;
  if (error)
    return <ErrorState title="Could not load categories" message={error} retry={onRetry} />;
  if (!hasCategories) {
    return (
      <EmptyState
        title="No categories found"
        description={
          search
            ? 'No categories matched your search criteria.'
            : 'Create categories to organize your product catalogue.'
        }
        action={onCreate ? { label: '+ Create First Category', onClick: onCreate } : undefined}
      />
    );
  }
  return null;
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
  const [fieldsCategory, setFieldsCategory] = useState<CategoryResponse | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CategoryResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify } = useNotification();

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.catalogue.listCategories({
        q: search.trim() || undefined,
        limit: 100,
        offset: 0,
      });
      setCategories(res.items);
      setTotal(res.total);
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

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const openCreateCategory = () => {
    setSelectedCategory(null);
    setModalOpen(true);
  };
  const showMobileBar =
    canManage &&
    !modalOpen &&
    !fieldsCategory &&
    !pendingDelete &&
    !isLoading &&
    !error &&
    categories.length > 0;

  return (
    <div
      className={`space-y-6 ${showMobileBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl text-slate-900 tracking-tight">Categories</h1>
          <p className="mt-1 text-xs text-slate-600">
            Hierarchical product taxonomies and display order ({total} total).
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreateCategory}
            className="hidden md:inline-flex touch-target items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 font-medium text-sm text-white hover:bg-emerald-700"
          >
            + Add Category
          </button>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label htmlFor="cat-search" className="sr-only">
          Search categories
        </label>
        <input
          id="cat-search"
          type="search"
          placeholder="Search categories by name or slug..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="touch-target w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none sm:max-w-xs"
        />
      </div>

      <CategoriesFeedbackState
        isLoading={isLoading}
        error={error}
        hasCategories={categories.length > 0}
        search={search}
        onRetry={loadCategories}
        onCreate={canManage ? openCreateCategory : undefined}
      />

      {!isLoading && !error && categories.length > 0 && (
        <>
          <div className="md:hidden space-y-3">
            {categories.map((c) => (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedCategory(c);
                  setModalOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    setSelectedCategory(c);
                    setModalOpen(true);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Edit category ${c.name}`}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
              >
                <div>
                  <div className="font-semibold text-sm text-slate-900 break-words">{c.name}</div>
                  <div className="font-mono text-xs text-slate-500 break-all">{c.slug}</div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="text-slate-600">
                    {c.parentId && categoryMap.has(c.parentId)
                      ? `Parent: ${categoryMap.get(c.parentId)}`
                      : 'Root Level'}
                  </span>
                  <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    {c.scope !== 'global' && (
                      <button
                        type="button"
                        onClick={() => setFieldsCategory(c)}
                        className="touch-target rounded-lg border border-emerald-200 px-3 py-1.5 font-medium text-emerald-700 hover:bg-emerald-50"
                      >
                        Fields
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(c);
                        setModalOpen(true);
                      }}
                      className="touch-target rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(c)}
                      className="touch-target rounded-lg border border-red-200 px-3 py-1.5 font-medium text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-xs text-slate-600">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">
                      Category Name
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Slug
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Parent Category
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {categories.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => {
                        setSelectedCategory(c);
                        setModalOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedCategory(c);
                          setModalOpen(true);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Edit category ${c.name}`}
                      className="hover:bg-slate-50/70 cursor-pointer transition focus-visible:outline-none focus-visible:bg-slate-100 focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-900 break-words">
                        {c.name}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-500 break-all">
                        {c.slug}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {c.parentId && categoryMap.has(c.parentId) ? (
                          <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-800">
                            {categoryMap.get(c.parentId)}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Root Level</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-2">
                          {c.scope !== 'global' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setFieldsCategory(c);
                              }}
                              className="touch-target rounded px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                            >
                              Fields
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCategory(c);
                              setModalOpen(true);
                            }}
                            className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPendingDelete(c);
                            }}
                            className="touch-target rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <MobileActionBar ariaLabel="Category actions" visible={showMobileBar}>
        <button
          type="button"
          onClick={openCreateCategory}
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
        categories={categories}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={loadCategories}
      />

      <CategoryAttributesModal category={fieldsCategory} onClose={() => setFieldsCategory(null)} />
    </div>
  );
}
