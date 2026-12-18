'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CANONICAL_PERMISSIONS,
  MASTER_ATTRIBUTE_VALUE_TYPE_LABELS,
  type BrandResponse,
  type CategoryResponse,
  type FormTemplateDto,
  type MasterAttributeDto,
  type MasterDataEntityType,
  type MasterModelDto,
  type MasterUnitDto,
  type PendingShareItemDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../context/auth-context';
import {
  MasterDataFormModal,
  type MasterDataCreatedEntity,
  type MasterDataKind,
} from '../components/master-data/master-data-form-modal';
import {
  MasterDataRowList,
  PendingReviewList,
  type MasterDataListRow,
} from '../components/master-data/master-data-lists';

import {
  TemplateEditorModal,
  type TemplateModalMode,
} from '../components/master-data/template-editor-modal';
import { TemplatesTabPanel } from '../components/master-data/templates-tab-panel';
import { fetchAllPaginated } from '../lib/catalogue-pagination';

type Tab = MasterDataKind | 'templates' | 'review';
const KIND_LABEL: Record<MasterDataKind | 'templates', string> = {
  templates: 'Template',
  models: 'Model',
  units: 'Unit',
  attributes: 'Attribute',
};

function buildMasterRows(
  tab: Tab,
  models: MasterModelDto[],
  units: MasterUnitDto[],
  attributes: MasterAttributeDto[],
): MasterDataListRow[] {
  if (tab === 'models') {
    return models.map((m) => ({
      id: m.id,
      title: m.name,
      sub: m.modelNumber || m.slug,
      scope: m.scope,
      vis: m.visibility,
      type: 'model' as const,
    }));
  }
  if (tab === 'units') {
    return units.map((u) => ({
      id: u.id,
      title: `${u.name} (${u.symbol})`,
      sub: u.slug,
      scope: u.scope,
      vis: u.visibility,
      type: 'unit' as const,
    }));
  }
  return attributes.map((a) => ({
    id: a.id,
    title: a.name,
    sub: MASTER_ATTRIBUTE_VALUE_TYPE_LABELS[a.valueType],
    scope: a.scope,
    vis: a.visibility,
    type: 'attribute' as const,
  }));
}

function MasterDataTabContent({
  tab,
  pending,
  templates,
  categories,
  rows,
  canManage,
  onReview,
  onTemplateAction,
  onDeleteTemplate,
  onEditRow,
  onDeleteRow,
  onShareRow,
}: {
  tab: Tab;
  pending: PendingShareItemDto[];
  templates: FormTemplateDto[];
  categories: CategoryResponse[];
  rows: MasterDataListRow[];
  canManage: boolean;
  onReview: (item: PendingShareItemDto, action: 'promote_global' | 'reject') => void;
  onTemplateAction: (mode: TemplateModalMode, tpl: FormTemplateDto) => void;
  onDeleteTemplate: (tpl: FormTemplateDto) => void;
  onEditRow: (id: string) => void;
  onDeleteRow: (row: MasterDataListRow) => void;
  onShareRow: (type: MasterDataEntityType, id: string) => void;
}) {
  if (tab === 'review') {
    return <PendingReviewList items={pending} onReview={onReview} />;
  }
  if (tab === 'templates') {
    return (
      <TemplatesTabPanel
        templates={templates}
        categories={categories}
        canManage={canManage}
        onAction={onTemplateAction}
        onDelete={onDeleteTemplate}
      />
    );
  }
  return (
    <MasterDataRowList
      rows={rows}
      canManage={canManage}
      onEdit={onEditRow}
      onDelete={onDeleteRow}
      onShare={onShareRow}
    />
  );
}

function MasterDataTabsBar({
  tab,
  isSuperAdmin,
  pendingCount,
  onSelect,
}: {
  tab: Tab;
  isSuperAdmin: boolean;
  pendingCount: number;
  onSelect: (next: Tab) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
      {(['templates', 'models', 'units', 'attributes'] as const).map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onSelect(t)}
          className={`touch-target rounded-md px-3 py-1.5 text-sm font-medium capitalize ${tab === t ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          {t}
        </button>
      ))}
      {isSuperAdmin && (
        <button
          type="button"
          onClick={() => onSelect('review')}
          className={`touch-target rounded-md px-3 py-1.5 text-sm font-medium ${tab === 'review' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          Review ({pendingCount})
        </button>
      )}
    </div>
  );
}

function findMasterEntity(
  tab: Tab,
  id: string,
  models: MasterModelDto[],
  units: MasterUnitDto[],
  attributes: MasterAttributeDto[],
): MasterDataCreatedEntity | undefined {
  if (tab === 'models') return models.find((m) => m.id === id);
  if (tab === 'units') return units.find((u) => u.id === id);
  return attributes.find((a) => a.id === id);
}

function MasterDataDialogs(props: {
  activeKind: MasterDataKind;
  pendingDelete: MasterDataListRow | null;
  pendingDeleteTemplate: FormTemplateDto | null;
  isDeleting: boolean;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDeleteTemplate: () => void;
  onCancelDeleteTemplate: () => void;
  tplModal: { open: boolean; mode: TemplateModalMode; template: FormTemplateDto | null };
  onCloseTemplateModal: () => void;
  categories: CategoryResponse[];
  attributes: MasterAttributeDto[];
  units: MasterUnitDto[];
  brands: BrandResponse[];
  editingItem: MasterDataCreatedEntity | null;
  modalOpen: boolean;
  onCloseFormModal: () => void;
  onReload: () => void;
  onAttributeCreated: (attr: MasterAttributeDto) => void;
}) {
  const {
    activeKind,
    pendingDelete,
    pendingDeleteTemplate,
    isDeleting,
    onConfirmDelete,
    onCancelDelete,
    onConfirmDeleteTemplate,
    onCancelDeleteTemplate,
    tplModal,
    onCloseTemplateModal,
    categories,
    attributes,
    units,
    brands,
    editingItem,
    modalOpen,
    onCloseFormModal,
    onReload,
    onAttributeCreated,
  } = props;
  return (
    <>
      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title={`Delete ${KIND_LABEL[activeKind]}`}
        message={pendingDelete ? `Are you sure you want to delete "${pendingDelete.title}"?` : ''}
        confirmLabel={`Delete ${KIND_LABEL[activeKind]}`}
        busy={isDeleting}
        onConfirm={onConfirmDelete}
        onCancel={onCancelDelete}
      />
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteTemplate)}
        title="Delete Template"
        message={
          pendingDeleteTemplate
            ? `Are you sure you want to delete "${pendingDeleteTemplate.name}"? Existing product specifications are preserved.`
            : ''
        }
        confirmLabel="Delete Template"
        busy={isDeleting}
        onConfirm={onConfirmDeleteTemplate}
        onCancel={onCancelDeleteTemplate}
      />
      <TemplateEditorModal
        isOpen={tplModal.open}
        mode={tplModal.mode}
        template={tplModal.template}
        categories={categories}
        attributes={attributes}
        units={units}
        onClose={onCloseTemplateModal}
        onSaved={onReload}
        onAttributeCreated={onAttributeCreated}
      />
      <MasterDataFormModal
        kind={activeKind}
        brands={brands}
        units={units}
        existingAttributes={attributes}
        item={editingItem}
        isOpen={modalOpen}
        onClose={onCloseFormModal}
        onSaved={onReload}
      />
    </>
  );
}

export default function AdminMasterDataScreen() {
  const { hasPermission, hasAnyPermission } = useAuth();
  const { notify } = useNotification();
  const canManage = hasAnyPermission([
    CANONICAL_PERMISSIONS.CATALOGUE_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  ]);
  const isSuperAdmin = hasPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE);

  const [tab, setTab] = useState<Tab>('templates');
  const [templates, setTemplates] = useState<FormTemplateDto[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [models, setModels] = useState<MasterModelDto[]>([]);
  const [units, setUnits] = useState<MasterUnitDto[]>([]);
  const [attributes, setAttributes] = useState<MasterAttributeDto[]>([]);
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [pending, setPending] = useState<PendingShareItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MasterDataCreatedEntity | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MasterDataListRow | null>(null);
  const [tplModal, setTplModal] = useState<{
    open: boolean;
    mode: TemplateModalMode;
    template: FormTemplateDto | null;
  }>({ open: false, mode: 'create', template: null });
  const [pendingDeleteTemplate, setPendingDeleteTemplate] = useState<FormTemplateDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [t, c, m, u, a, b, p] = await Promise.all([
        apiClient.masterData.templates.list({ limit: 100 }),
        fetchAllPaginated((offset, limit) => apiClient.catalogue.listCategories({ limit, offset })),
        apiClient.masterData.listModels(),
        apiClient.masterData.listUnits(),
        apiClient.masterData.listAttributes({ limit: 100 }),
        apiClient.catalogue.listBrands({ limit: 100 }),
        isSuperAdmin ? apiClient.masterData.listPendingShares() : Promise.resolve({ items: [] }),
      ]);
      setTemplates(t.items);
      setCategories(c);
      setModels(m.items);
      setUnits(u.items);
      setAttributes(a.items);
      setBrands(b.items);
      setPending(p.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load master data');
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleShare = async (entityType: MasterDataEntityType, id: string) => {
    await apiClient.masterData.shareRecord(entityType, id);
    notify({ type: 'success', message: 'Shared for Super Admin review.' });
    void loadData();
  };

  const handleReview = async (item: PendingShareItemDto, action: 'promote_global' | 'reject') => {
    await apiClient.masterData.reviewPendingShare(item.entityType, item.id, { action });
    notify({
      type: 'success',
      message: action === 'promote_global' ? 'Promoted to Global Library.' : 'Returned to private.',
    });
    void loadData();
  };

  const handleEdit = (id: string) => {
    const found = findMasterEntity(tab, id, models, units, attributes);
    if (!found) return;
    setEditingItem(found);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      const deleters: Partial<Record<MasterDataEntityType, (id: string) => Promise<unknown>>> = {
        model: (id) => apiClient.masterData.deleteModel(id),
        unit: (id) => apiClient.masterData.deleteUnit(id),
        attribute: (id) => apiClient.masterData.deleteAttribute(id),
      };
      await deleters[pendingDelete.type]?.(pendingDelete.id);
      setPendingDelete(null);
      void loadData();
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete record',
      });
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!pendingDeleteTemplate) return;
    setIsDeleting(true);
    try {
      await apiClient.masterData.templates.delete(pendingDeleteTemplate.id);
      setPendingDeleteTemplate(null);
      notify({ type: 'success', message: 'Template deleted.' });
      void loadData();
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete template',
      });
      setPendingDeleteTemplate(null);
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) return <LoadingState label="Loading master data..." />;
  if (error) return <ErrorState title="Master Data Error" message={error} retry={loadData} />;

  const activeKind: MasterDataKind = tab === 'review' || tab === 'templates' ? 'models' : tab;
  const rows = buildMasterRows(tab, models, units, attributes);
  const hasOverlay = Boolean(modalOpen || tplModal.open || pendingDelete || pendingDeleteTemplate);
  const showMobileBar = canManage && tab !== 'review' && !hasOverlay;
  const addButtonLabel = tab === 'templates' ? '+ Add Template' : `+ Add ${KIND_LABEL[activeKind]}`;

  const openCreate = () => {
    if (tab === 'templates') {
      setTplModal({ open: true, mode: 'create', template: null });
      return;
    }
    setEditingItem(null);
    setModalOpen(true);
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
        {canManage && tab !== 'review' && (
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
        tab={tab}
        isSuperAdmin={isSuperAdmin}
        pendingCount={pending.length}
        onSelect={setTab}
      />

      <MasterDataTabContent
        tab={tab}
        pending={pending}
        templates={templates}
        categories={categories}
        rows={rows}
        canManage={canManage}
        onReview={(item, act) => void handleReview(item, act)}
        onTemplateAction={(mode, tpl) => setTplModal({ open: true, mode, template: tpl })}
        onDeleteTemplate={setPendingDeleteTemplate}
        onEditRow={handleEdit}
        onDeleteRow={setPendingDelete}
        onShareRow={(type, id) => void handleShare(type, id)}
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
        pendingDelete={pendingDelete}
        pendingDeleteTemplate={pendingDeleteTemplate}
        isDeleting={isDeleting}
        onConfirmDelete={handleDelete}
        onCancelDelete={() => setPendingDelete(null)}
        onConfirmDeleteTemplate={handleDeleteTemplate}
        onCancelDeleteTemplate={() => setPendingDeleteTemplate(null)}
        tplModal={tplModal}
        onCloseTemplateModal={() => setTplModal({ open: false, mode: 'create', template: null })}
        categories={categories}
        attributes={attributes}
        units={units}
        brands={brands}
        editingItem={editingItem}
        modalOpen={modalOpen}
        onCloseFormModal={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onReload={() => void loadData()}
        onAttributeCreated={(attr) => setAttributes((prev) => [...prev, attr])}
      />
    </div>
  );
}
