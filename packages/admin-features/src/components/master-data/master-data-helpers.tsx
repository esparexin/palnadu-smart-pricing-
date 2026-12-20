import { apiClient } from '@palnadu/api-client';
import {
  MASTER_ATTRIBUTE_VALUE_TYPE_LABELS,
  type MasterAttributeDto,
  type MasterDataEntityType,
  type MasterModelDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { fetchAllPaginated } from '../../lib/catalogue-pagination';
import type { MasterDataCreatedEntity, MasterDataKind } from './master-data-form-modal';
import type { MasterDataListRow } from './master-data-lists';

export type MasterDataTab = MasterDataKind | 'templates' | 'review';

export const MASTER_DATA_KIND_LABEL: Record<MasterDataKind | 'templates', string> = {
  templates: 'Template',
  models: 'Model',
  units: 'Unit',
  attributes: 'Attribute',
};

export function buildMasterRows(
  tab: MasterDataTab,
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

export function findMasterEntity(
  tab: MasterDataTab,
  id: string,
  models: MasterModelDto[],
  units: MasterUnitDto[],
  attributes: MasterAttributeDto[],
): MasterDataCreatedEntity | undefined {
  if (tab === 'models') return models.find((m) => m.id === id);
  if (tab === 'units') return units.find((u) => u.id === id);
  return attributes.find((a) => a.id === id);
}

export function fetchMasterDataBundle(isSuperAdmin: boolean) {
  return Promise.all([
    apiClient.masterData.templates.list({ limit: 100 }),
    fetchAllPaginated((offset, limit) => apiClient.catalogue.listCategories({ limit, offset })),
    apiClient.masterData.listModels(),
    apiClient.masterData.listUnits(),
    apiClient.masterData.listAttributes({ limit: 100 }),
    apiClient.catalogue.listBrands({ limit: 100 }),
    isSuperAdmin ? apiClient.masterData.listPendingShares() : Promise.resolve({ items: [] }),
  ]);
}

export async function deleteMasterRow(row: MasterDataListRow): Promise<void> {
  const deleters: Partial<Record<MasterDataEntityType, (id: string) => Promise<unknown>>> = {
    model: (id) => apiClient.masterData.deleteModel(id),
    unit: (id) => apiClient.masterData.deleteUnit(id),
    attribute: (id) => apiClient.masterData.deleteAttribute(id),
  };
  await deleters[row.type]?.(row.id);
}
