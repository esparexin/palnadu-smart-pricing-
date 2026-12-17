'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CANONICAL_PERMISSIONS,
  MASTER_ATTRIBUTE_VALUE_TYPE_LABELS,
  type BrandResponse,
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

type Tab = MasterDataKind | 'review';
const KIND_LABEL: Record<MasterDataKind, string> = {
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

export default function AdminMasterDataScreen() {
  const { hasPermission, hasAnyPermission } = useAuth();
  const { notify } = useNotification();
  const canManage = hasAnyPermission([
    CANONICAL_PERMISSIONS.CATALOGUE_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  ]);
  const isSuperAdmin = hasPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE);

  const [tab, setTab] = useState<Tab>('models');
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
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, u, a, b, p] = await Promise.all([
        apiClient.masterData.listModels(),
        apiClient.masterData.listUnits(),
        apiClient.masterData.listAttributes({ limit: 100 }),
        apiClient.catalogue.listBrands({ limit: 100 }),
        isSuperAdmin ? apiClient.masterData.listPendingShares() : Promise.resolve({ items: [] }),
      ]);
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
    const found =
      tab === 'models'
        ? models.find((m) => m.id === id)
        : tab === 'units'
          ? units.find((u) => u.id === id)
          : attributes.find((a) => a.id === id);
    if (!found) return;
    setEditingItem(found);
    setModalOpen(true);
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      if (pendingDelete.type === 'model') {
        await apiClient.masterData.deleteModel(pendingDelete.id);
      } else if (pendingDelete.type === 'unit') {
        await apiClient.masterData.deleteUnit(pendingDelete.id);
      } else if (pendingDelete.type === 'attribute') {
        await apiClient.masterData.deleteAttribute(pendingDelete.id);
      }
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

  if (loading) return <LoadingState label="Loading master data..." />;
  if (error) return <ErrorState title="Master Data Error" message={error} retry={loadData} />;

  const activeKind: MasterDataKind = tab === 'review' ? 'models' : tab;
  const rows = buildMasterRows(tab, models, units, attributes);
  const showMobileBar = canManage && tab !== 'review' && !modalOpen && !pendingDelete;

  const openCreate = () => {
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
            Global and shop-specific models, units, and attributes.
          </p>
        </div>
        {canManage && tab !== 'review' && (
          <button
            type="button"
            onClick={openCreate}
            className="touch-target hidden rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 md:inline-flex"
          >
            + Add {KIND_LABEL[tab]}
          </button>
        )}
      </div>

      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-2">
        {(['models', 'units', 'attributes'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`touch-target rounded-md px-3 py-1.5 text-sm font-medium capitalize ${tab === t ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {t}
          </button>
        ))}
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setTab('review')}
            className={`touch-target rounded-md px-3 py-1.5 text-sm font-medium ${tab === 'review' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            Review ({pending.length})
          </button>
        )}
      </div>

      {tab === 'review' ? (
        <PendingReviewList items={pending} onReview={(item, act) => void handleReview(item, act)} />
      ) : (
        <MasterDataRowList
          rows={rows}
          canManage={canManage}
          onEdit={handleEdit}
          onDelete={setPendingDelete}
          onShare={(type, id) => void handleShare(type, id)}
        />
      )}

      <MobileActionBar ariaLabel="Master data actions" visible={showMobileBar}>
        <button
          type="button"
          onClick={openCreate}
          className="touch-target w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
        >
          + Add {KIND_LABEL[activeKind]}
        </button>
      </MobileActionBar>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title={`Delete ${KIND_LABEL[activeKind]}`}
        message={
          pendingDelete ? `Are you sure you want to delete "${pendingDelete.title}"?` : ''
        }
        confirmLabel={`Delete ${KIND_LABEL[activeKind]}`}
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />

      <MasterDataFormModal
        kind={activeKind}
        brands={brands}
        units={units}
        existingAttributes={attributes}
        item={editingItem}
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingItem(null);
        }}
        onSaved={() => void loadData()}
      />
    </div>
  );
}
