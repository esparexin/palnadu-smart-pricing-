'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CANONICAL_PERMISSIONS,
  PERMISSION_GROUPS,
  type CategoryResponse,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { CategoriesContent } from '../components/catalogue/categories-list-view';
import { CategoriesToolbar } from '../components/catalogue/categories-toolbar';
import { CategoryAttributesModal } from '../components/catalogue/category-attributes-modal';
import type { CategoryRowActions } from '../components/catalogue/category-list-items';
import { CategoryModal } from '../components/catalogue/category-modal';
import { useAuth } from '../context/auth-context';
import { useCategoriesScreen } from '../hooks/use-categories-screen';

export default function CategoriesPage() {
  const { hasAnyPermission, hasPermission } = useAuth();
  const canManage = hasAnyPermission(PERMISSION_GROUPS.CATALOGUE_MANAGE);
  const isSuperAdmin = hasPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE);
  const state = useCategoriesScreen(isSuperAdmin);
  const { notify } = useNotification();

  const [modalOpen, setModalOpen] = useState(false);
  const [globalCreateMode, setGlobalCreateMode] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<CategoryResponse | null>(null);
  const [defaultParentId, setDefaultParentId] = useState<string | null>(null);
  const [fieldsCategory, setFieldsCategory] = useState<CategoryResponse | null>(null);
  const [pendingDelete, setPendingDelete] = useState<CategoryResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      if (pendingDelete.scope === 'global' && isSuperAdmin) {
        await apiClient.masterData.deleteGlobalCategory(pendingDelete.id);
      } else {
        await apiClient.catalogue.deleteCategory(pendingDelete.id);
      }
      setPendingDelete(null);
      await state.loadCategories();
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

  const openCreateCategory = (parentId: string | null = null, globalMode = false) => {
    setSelectedCategory(null);
    setDefaultParentId(parentId);
    setGlobalCreateMode(globalMode);
    setModalOpen(true);
  };

  const openEditCategory = (cat: CategoryResponse) => {
    setSelectedCategory(cat);
    setDefaultParentId(null);
    setGlobalCreateMode(cat.scope === 'global');
    setModalOpen(true);
  };

  const hasOverlay = modalOpen || Boolean(fieldsCategory) || Boolean(pendingDelete);
  const showMobileBar =
    canManage && !hasOverlay && !state.isLoading && !state.error && state.treeRows.length > 0;

  const rowActions: CategoryRowActions = {
    canManage,
    isSuperAdmin,
    enabledSet: state.enabledSet,
    onToggleExpand: state.toggleExpand,
    onToggleEnabled: state.toggleEnableCategory,
    onSubcategory: (cat, globalMode) => openCreateCategory(cat.id, globalMode),
    onFields: setFieldsCategory,
    onEdit: openEditCategory,
    onArchiveToggle: (cat) =>
      void state.setCategoryStatus(cat, cat.status === 'archived' ? 'active' : 'archived'),
    onDelete: setPendingDelete,
  };

  return (
    <div
      className={`space-y-4 ${showMobileBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Categories</h1>
          <p className="mt-0.5 text-xs text-slate-600">
            {state.isConfigured
              ? `${state.enabledSet.size} categories enabled for this storefront`
              : 'All active categories visible on storefront (custom enablement not yet set)'}
            .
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
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => openCreateCategory(null, true)}
                className="touch-target inline-flex items-center justify-center rounded-lg border border-emerald-600 bg-white px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
              >
                + Global Category
              </button>
            )}
            <button
              type="button"
              onClick={() => openCreateCategory(null, false)}
              className="hidden touch-target items-center justify-center rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover md:inline-flex"
            >
              + Add Category
            </button>
          </div>
        )}
      </div>

      <CategoriesToolbar
        viewTab={state.viewTab}
        onTabChange={state.setViewTab}
        search={state.search}
        onSearchChange={state.setSearch}
        canManage={canManage}
        hasEnabledChanges={state.hasEnabledChanges}
        isSavingEnabled={state.isSavingEnabled}
        onExpandAll={state.expandAll}
        onCollapseAll={state.collapseAll}
        onSaveEnabled={() => void state.saveEnabledCategories()}
      />

      <CategoriesContent
        isLoading={state.isLoading}
        error={state.error}
        treeRows={state.treeRows}
        search={state.search}
        canManage={canManage}
        rowActions={rowActions}
        onRetry={() => void state.loadCategories()}
        onAddRoot={() => openCreateCategory(null, false)}
      />

      <MobileActionBar ariaLabel="Category actions" visible={showMobileBar}>
        <button
          type="button"
          onClick={() => openCreateCategory(null, false)}
          className="touch-target flex w-full items-center justify-center rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover"
        >
          + Add Category
        </button>
      </MobileActionBar>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title="Delete Category"
        message={
          pendingDelete
            ? `Are you sure you want to delete "${pendingDelete.name}"? Deletion is blocked if subcategories, products, templates, or attributes still reference it.`
            : ''
        }
        confirmLabel="Delete Category"
        busy={isDeleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setPendingDelete(null)}
      />

      <CategoryModal
        category={selectedCategory}
        defaultParentId={defaultParentId}
        globalMode={globalCreateMode}
        isSuperAdmin={isSuperAdmin}
        categories={state.categories}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => void state.loadCategories()}
      />

      <CategoryAttributesModal
        category={fieldsCategory}
        categories={state.categories}
        isSuperAdmin={isSuperAdmin}
        onClose={() => setFieldsCategory(null)}
      />
    </div>
  );
}
