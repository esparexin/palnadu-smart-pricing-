'use client';

import React from 'react';
import { CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { MasterDataDialogs } from '../components/master-data/master-data-dialogs';
import type { MasterDataKind } from '../components/master-data/master-data-form-modal';
import {
  buildMasterRows,
  MASTER_DATA_KIND_LABEL,
} from '../components/master-data/master-data-helpers';
import {
  MasterDataTabContent,
  MasterDataTabsBar,
} from '../components/master-data/master-data-tabs';
import { useAuth } from '../context/auth-context';
import { useMasterDataScreenState } from '../hooks/use-master-data';

export default function AdminMasterDataScreen() {
  const { hasPermission, hasAnyPermission } = useAuth();
  const canManage = hasAnyPermission([
    CANONICAL_PERMISSIONS.CATALOGUE_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  ]);
  const isSuperAdmin = hasPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE);
  const state = useMasterDataScreenState(isSuperAdmin);

  if (state.loading) return <LoadingState label="Loading master data..." />;
  if (state.error)
    return <ErrorState title="Master Data Error" message={state.error} retry={state.loadData} />;

  const activeKind: MasterDataKind =
    state.tab === 'review' || state.tab === 'templates' ? 'models' : state.tab;
  const rows = buildMasterRows(state.tab, state.models, state.units, state.attributes);
  const hasOverlay = Boolean(
    state.modalOpen || state.tplModal.open || state.pendingDelete || state.pendingDeleteTemplate,
  );
  const showMobileBar = canManage && state.tab !== 'review' && !hasOverlay;
  const addButtonLabel =
    state.tab === 'templates' ? '+ Add Template' : `+ Add ${MASTER_DATA_KIND_LABEL[activeKind]}`;

  const openCreate = () => {
    if (state.tab === 'templates') {
      state.setTplModal({ open: true, mode: 'create', template: null });
      return;
    }
    state.setEditingItem(null);
    state.setModalOpen(true);
  };

  return (
    <div
      className={`space-y-5 ${showMobileBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-6' : 'md:pb-6'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Master Data</h1>
          <p className="mt-1 text-sm text-slate-500">
            Global and shop-specific templates, models, units, and attributes.
          </p>
        </div>
        {canManage && state.tab !== 'review' && (
          <button
            type="button"
            onClick={openCreate}
            className="touch-target hidden rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 md:inline-flex"
          >
            {addButtonLabel}
          </button>
        )}
      </div>

      <MasterDataTabsBar
        tab={state.tab}
        isSuperAdmin={isSuperAdmin}
        pendingCount={state.pending.length}
        onSelect={state.setTab}
      />

      <MasterDataTabContent
        tab={state.tab}
        pending={state.pending}
        templates={state.templates}
        categories={state.categories}
        rows={rows}
        canManage={canManage}
        onReview={(item, act) => void state.handleReview(item, act)}
        onTemplateAction={(mode, tpl) => state.setTplModal({ open: true, mode, template: tpl })}
        onDeleteTemplate={state.setPendingDeleteTemplate}
        onEditRow={state.handleEdit}
        onDeleteRow={state.setPendingDelete}
        onShareRow={(type, id) => void state.handleShare(type, id)}
      />

      <MobileActionBar ariaLabel="Master data actions" visible={showMobileBar}>
        <button
          type="button"
          onClick={openCreate}
          className="touch-target w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          {addButtonLabel}
        </button>
      </MobileActionBar>

      <MasterDataDialogs
        activeKind={activeKind}
        pendingDelete={state.pendingDelete}
        pendingDeleteTemplate={state.pendingDeleteTemplate}
        isDeleting={state.isDeleting}
        onConfirmDelete={state.handleDelete}
        onCancelDelete={() => state.setPendingDelete(null)}
        onConfirmDeleteTemplate={state.handleDeleteTemplate}
        onCancelDeleteTemplate={() => state.setPendingDeleteTemplate(null)}
        tplModal={state.tplModal}
        onCloseTemplateModal={() =>
          state.setTplModal({ open: false, mode: 'create', template: null })
        }
        categories={state.categories}
        attributes={state.attributes}
        units={state.units}
        brands={state.brands}
        editingItem={state.editingItem}
        modalOpen={state.modalOpen}
        onCloseFormModal={() => {
          state.setModalOpen(false);
          state.setEditingItem(null);
        }}
        onReload={() => void state.loadData()}
        onAttributeCreated={(attr) => state.setAttributes((prev) => [...prev, attr])}
      />
    </div>
  );
}
