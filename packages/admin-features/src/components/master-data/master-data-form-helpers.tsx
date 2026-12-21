import {
  formatAttributeOptionsCsv,
  slugify,
  validateSlug,
  type MasterAttributeDto,
  type MasterModelDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import {
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
} from '../catalogue/attribute-form-fields';

export function validateBeforeMasterSave(params: {
  kind: MasterDataKind;
  attrDraft: AttributeDraft;
  existingAttributes: readonly MasterAttributeDto[];
  itemId?: string;
  values: MasterValues;
  validateForm: (v: MasterValues) => boolean;
  setAttrError: (err: string | null) => void;
}): boolean {
  if (params.kind === 'attributes') {
    const check = validateAttributeDraft(
      params.attrDraft,
      params.existingAttributes,
      params.itemId,
    );
    if (check.error) {
      params.setAttrError(check.error);
      return false;
    }
    params.setAttrError(null);
    return true;
  }
  return params.validateForm(params.values);
}

export type MasterValues = { name: string; symbolOrCode: string };
export const MASTER_FIELD_IDS = {
  name: 'master-name',
  symbolOrCode: 'master-symbol-code',
} as const;

export function buildMasterValidators(kind: MasterDataKind) {
  return {
    name: (v: MasterValues) => {
      if (!v.name.trim()) return 'Name is required.';
      return validateSlug(slugify(v.name)) ? 'Name must include letters or numbers.' : null;
    },
    symbolOrCode: (v: MasterValues) =>
      kind === 'units' && !v.symbolOrCode.trim() ? 'Unit symbol is required.' : null,
  };
}

export type MasterDataKind = 'models' | 'units' | 'attributes';
export type MasterDataCreatedEntity = MasterModelDto | MasterUnitDto | MasterAttributeDto;

export const MASTER_KIND_LABELS: Record<MasterDataKind, string> = {
  models: 'Model',
  units: 'Unit',
  attributes: 'Attribute',
};

export function initialAttributeDraft(item?: MasterDataCreatedEntity | null): AttributeDraft {
  const attr = item && 'valueType' in item ? item : null;
  return {
    name: attr?.name ?? '',
    valueType: attr?.valueType ?? 'text',
    unitId: attr?.unitId ?? '',
    optionsCsv: attr ? formatAttributeOptionsCsv(attr.options) : '',
    conditionalRule: attr?.conditionalRule ?? null,
    minValue: attr?.minValue !== undefined && attr?.minValue !== null ? String(attr.minValue) : '',
    maxValue: attr?.maxValue !== undefined && attr?.maxValue !== null ? String(attr.maxValue) : '',
    stepValue:
      attr?.stepValue !== undefined && attr?.stepValue !== null ? String(attr.stepValue) : '',
    validationRegex: attr?.validationRegex ?? '',
    displayGroup: attr?.displayGroup ?? '',
    isSearchable: attr?.isSearchable ?? true,
    isFilterable: attr?.isFilterable ?? true,
    isDisplayable: attr?.isDisplayable ?? true,
  };
}

export function extractInitialMasterValues(
  item?: MasterDataCreatedEntity | null,
  defaultBrandId?: string,
) {
  const unitItem = item && 'symbol' in item ? item : null;
  const modelItem = item && 'modelNumber' in item ? item : null;
  return {
    name: item?.name ?? '',
    symbol: unitItem?.symbol ?? modelItem?.modelNumber ?? '',
    brandId: modelItem?.brandId ?? defaultBrandId ?? '',
    mpn: modelItem?.mpn ?? '',
    barcode: modelItem?.barcode ?? '',
    gtin: modelItem?.gtin ?? '',
  };
}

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
    const modelItem = params.item && 'modelNumber' in params.item ? params.item : null;
    const payload = {
      name: trimmed,
      slug,
      brandId: params.brandId || params.defaultBrandId || null,
      categoryId: modelItem?.categoryId ?? params.defaultCategoryId ?? null,
      modelNumber: params.symbolOrCode.trim() || null,
      mpn: params.mpn?.trim() || null,
      barcode: params.barcode?.trim() || null,
      gtin: params.gtin?.trim() || null,
    };
    return params.item
      ? apiClient.masterData.updateModel(params.item.id, payload)
      : apiClient.masterData.createModel(payload);
  }
  const payload = toMasterAttributePayload(params.attrDraft);
  return params.item
    ? apiClient.masterData.updateAttribute(params.item.id, payload)
    : apiClient.masterData.createAttribute(payload);
}
