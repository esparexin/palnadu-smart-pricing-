'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  CANONICAL_PERMISSIONS,
  type BrandResponse,
  type MasterAttributeDto,
  type MasterDataEntityType,
  type MasterModelDto,
  type MasterUnitDto,
  type PendingShareItemDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../context/auth-context';
import {
  MasterDataFormModal,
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
    sub: a.valueType,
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

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, u, a, b, p] = await Promise.all([
        apiClient.masterData.listModels(),
        apiClient.masterData.listUnits(),
        apiClient.masterData.listAttributes(),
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

  if (loading) return <LoadingState label="Loading master data..." />;
  if (error) return <ErrorState title="Master Data Error" message={error} retry={loadData} />;

  const activeKind: MasterDataKind = tab === 'review' ? 'models' : tab;
  const rows = buildMasterRows(tab, models, units, attributes);
  const showMobileBar = canManage && tab !== 'review' && !modalOpen;

  return (
    <div
      className={`space-y-5 ${showMobileBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-6' : 'md:pb-6'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-bold text-2xl text-slate-900 tracking-tight">Master Data</h1>
          <p className="mt-1 text-slate-500 text-sm">
            Global and shop-specific models, units, and attributes.
          </p>
        </div>
        {canManage && tab !== 'review' && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="touch-target hidden rounded-md bg-emerald-700 px-4 py-2 font-semibold text-sm text-white hover:bg-emerald-800 md:inline-flex"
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
            className={`touch-target rounded-md px-3 py-1.5 font-medium text-sm capitalize ${tab === t ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
          >
            {t}
          </button>
        ))}
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setTab('review')}
            className={`touch-target rounded-md px-3 py-1.5 font-medium text-sm ${tab === 'review' ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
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
          onShare={(type, id) => void handleShare(type, id)}
        />
      )}

      <MobileActionBar ariaLabel="Master data actions" visible={showMobileBar}>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="touch-target w-full rounded-md bg-emerald-700 px-4 py-2.5 font-semibold text-sm text-white"
        >
          + Add {KIND_LABEL[activeKind]}
        </button>
      </MobileActionBar>

      <MasterDataFormModal
        kind={activeKind}
        brands={brands}
        units={units}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => void loadData()}
      />
    </div>
  );
}
