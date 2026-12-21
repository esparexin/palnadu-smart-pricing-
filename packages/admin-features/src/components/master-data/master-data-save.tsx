import { slugify } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { toMasterAttributePayload, type AttributeDraft } from '../catalogue/attribute-form-fields';
import {
  extractInitialMasterValues,
  initialAttributeDraft,
  type MasterDataCreatedEntity,
  type MasterDataKind,
} from './master-data-form-helpers';

export function checkMasterDirty(params: {
  kind: MasterDataKind;
  item?: MasterDataCreatedEntity | null;
  defaultBrandId?: string;
  name: string;
  symbolOrCode: string;
  brandId: string;
  mpn?: string;
  barcode?: string;
  gtin?: string;
  attrDraft: AttributeDraft;
}): boolean {
  if (params.kind === 'attributes') {
    return JSON.stringify(params.attrDraft) !== JSON.stringify(initialAttributeDraft(params.item));
  }
  const initial = extractInitialMasterValues(params.item, params.defaultBrandId);
  return (
    params.name !== initial.name ||
    params.symbolOrCode !== initial.symbol ||
    params.brandId !== initial.brandId ||
    (params.mpn ?? '') !== initial.mpn ||
    (params.barcode ?? '') !== initial.barcode ||
    (params.gtin ?? '') !== initial.gtin
  );
}

const trimOrNull = (v?: string) => v?.trim() || null;

function saveModelRecord(params: {
  item?: MasterDataCreatedEntity | null;
  trimmed: string;
  slug: string;
  symbolOrCode: string;
  brandId: string;
  mpn?: string;
  barcode?: string;
  gtin?: string;
  defaultBrandId?: string;
  defaultCategoryId?: string;
}) {
  const existing = params.item;
  const modelItem = existing && 'modelNumber' in existing ? existing : null;
  const payload = {
    name: params.trimmed,
    slug: params.slug,
    brandId: params.brandId || params.defaultBrandId || null,
    categoryId: modelItem?.categoryId ?? params.defaultCategoryId ?? null,
    modelNumber: trimOrNull(params.symbolOrCode),
    mpn: trimOrNull(params.mpn),
    barcode: trimOrNull(params.barcode),
    gtin: trimOrNull(params.gtin),
  };
  return existing
    ? apiClient.masterData.updateModel(existing.id, payload)
    : apiClient.masterData.createModel(payload);
}

export async function saveMasterRecord(params: {
  kind: MasterDataKind;
  item?: MasterDataCreatedEntity | null;
  name: string;
  symbolOrCode: string;
  brandId: string;
  mpn?: string;
  barcode?: string;
  gtin?: string;
  defaultBrandId?: string;
  defaultCategoryId?: string;
  attrDraft: AttributeDraft;
}): Promise<MasterDataCreatedEntity> {
  const trimmed = params.name.trim();
  const slug = slugify(trimmed);
  if (params.kind === 'units') {
    const payload = { name: trimmed, symbol: params.symbolOrCode.trim() || trimmed, slug };
    return params.item
      ? apiClient.masterData.updateUnit(params.item.id, payload)
      : apiClient.masterData.createUnit(payload);
  }
  if (params.kind === 'models') {
    return saveModelRecord({ ...params, trimmed, slug });
  }
  const payload = toMasterAttributePayload(params.attrDraft);
  return params.item
    ? apiClient.masterData.updateAttribute(params.item.id, payload)
    : apiClient.masterData.createAttribute(payload);
}
