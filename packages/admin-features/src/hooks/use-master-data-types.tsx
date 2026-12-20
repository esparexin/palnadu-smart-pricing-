'use client';

import type {
  BrandResponse,
  CategoryResponse,
  FormTemplateDto,
  MasterAttributeDto,
  MasterModelDto,
  MasterUnitDto,
  PendingShareItemDto,
} from '@palnadu/contracts';
import type { TemplateModalMode } from '../components/master-data/template-editor-modal';

export interface MasterDataListsState {
  templates: FormTemplateDto[];
  categories: CategoryResponse[];
  models: MasterModelDto[];
  units: MasterUnitDto[];
  attributes: MasterAttributeDto[];
  brands: BrandResponse[];
  pending: PendingShareItemDto[];
}

export const INITIAL_MASTER_DATA: MasterDataListsState = {
  templates: [],
  categories: [],
  models: [],
  units: [],
  attributes: [],
  brands: [],
  pending: [],
};

export interface TemplateModalState {
  open: boolean;
  mode: TemplateModalMode;
  template: FormTemplateDto | null;
}

export async function runMasterDelete(params: {
  action: () => Promise<unknown>;
  clear: () => void;
  fallbackMsg: string;
  successMsg?: string;
  setIsDeleting: (v: boolean) => void;
  notify: (opts: { type: 'success' | 'error'; message: string }) => void;
  reload: () => void;
}) {
  const { action, clear, fallbackMsg, successMsg, setIsDeleting, notify, reload } = params;
  setIsDeleting(true);
  try {
    await action();
    clear();
    if (successMsg) notify({ type: 'success', message: successMsg });
    reload();
  } catch (err) {
    notify({ type: 'error', message: err instanceof Error ? err.message : fallbackMsg });
    clear();
  } finally {
    setIsDeleting(false);
  }
}
