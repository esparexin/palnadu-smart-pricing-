'use client';

import { useCallback, useEffect, useState } from 'react';
import type {
  MasterAttributeDto,
  MasterDataEntityType,
  PendingShareItemDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import type { MasterDataCreatedEntity } from '../components/master-data/master-data-form-modal';
import {
  deleteMasterRow,
  fetchMasterDataBundle,
  findMasterEntity,
  type MasterDataTab,
} from '../components/master-data/master-data-helpers';
import type { MasterDataListRow } from '../components/master-data/master-data-lists';
import {
  INITIAL_MASTER_DATA,
  runMasterDelete,
  type MasterDataListsState,
  type TemplateModalState,
} from './use-master-data-types';

export function useMasterDataScreenState(isSuperAdmin: boolean) {
  const { notify } = useNotification();
  const [tab, setTab] = useState<MasterDataTab>('templates');
  const [data, setData] = useState<MasterDataListsState>(INITIAL_MASTER_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MasterDataCreatedEntity | null>(null);
  const [pendingDelete, setPendingDelete] = useState<MasterDataListRow | null>(null);
  const [tplModal, setTplModal] = useState<TemplateModalState>({
    open: false,
    mode: 'create',
    template: null,
  });
  const [pendingDeleteTemplate, setPendingDeleteTemplate] = useState<
    MasterDataListsState['templates'][number] | null
  >(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [t, c, m, u, a, b, p] = await fetchMasterDataBundle(isSuperAdmin);
      setData({
        templates: t.items,
        categories: c,
        models: m.items,
        units: u.items,
        attributes: a.items,
        brands: b.items,
        pending: p.items,
      });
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
    const found = findMasterEntity(tab, id, data.models, data.units, data.attributes);
    if (!found) return;
    setEditingItem(found);
    setModalOpen(true);
  };

  const reload = () => void loadData();

  return {
    tab,
    setTab,
    ...data,
    setAttributes: (updater: (prev: MasterAttributeDto[]) => MasterAttributeDto[]) =>
      setData((prev) => ({ ...prev, attributes: updater(prev.attributes) })),
    loading,
    error,
    modalOpen,
    setModalOpen,
    editingItem,
    setEditingItem,
    pendingDelete,
    setPendingDelete,
    tplModal,
    setTplModal,
    pendingDeleteTemplate,
    setPendingDeleteTemplate,
    isDeleting,
    loadData,
    handleShare,
    handleReview,
    handleEdit,
    handleDelete: () =>
      pendingDelete
        ? runMasterDelete({
            action: () => deleteMasterRow(pendingDelete),
            clear: () => setPendingDelete(null),
            fallbackMsg: 'Failed to delete record',
            setIsDeleting,
            notify,
            reload,
          })
        : Promise.resolve(),
    handleDeleteTemplate: () =>
      pendingDeleteTemplate
        ? runMasterDelete({
            action: () => apiClient.masterData.templates.delete(pendingDeleteTemplate.id),
            clear: () => setPendingDeleteTemplate(null),
            fallbackMsg: 'Failed to delete template',
            successMsg: 'Template deleted.',
            setIsDeleting,
            notify,
            reload,
          })
        : Promise.resolve(),
  };
}
