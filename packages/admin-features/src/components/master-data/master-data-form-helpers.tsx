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

function strOrEmpty(v: unknown): string {
  return v !== undefined && v !== null ? String(v) : '';
}

export function initialAttributeDraft(item?: MasterDataCreatedEntity | null): AttributeDraft {
  const attr = item && 'valueType' in item ? item : null;
  if (!attr) {
    return {
      name: '',
      valueType: 'text',
      unitId: '',
      optionsCsv: '',
      conditionalRule: null,
      minValue: '',
      maxValue: '',
      stepValue: '',
      validationRegex: '',
      displayGroup: '',
      isSearchable: true,
      isFilterable: true,
      isDisplayable: true,
    };
  }
  return {
    name: attr.name,
    valueType: attr.valueType,
    unitId: strOrEmpty(attr.unitId),
    optionsCsv: formatAttributeOptionsCsv(attr.options),
    conditionalRule: attr.conditionalRule ?? null,
    minValue: strOrEmpty(attr.minValue),
    maxValue: strOrEmpty(attr.maxValue),
    stepValue: strOrEmpty(attr.stepValue),
    validationRegex: strOrEmpty(attr.validationRegex),
    displayGroup: strOrEmpty(attr.displayGroup),
    isSearchable: attr.isSearchable ?? true,
    isFilterable: attr.isFilterable ?? true,
    isDisplayable: attr.isDisplayable ?? true,
  };
}

export function extractInitialMasterValues(
  item?: MasterDataCreatedEntity | null,
  defaultBrandId?: string,
) {
  const unitItem = item && 'symbol' in item ? item : null;
  const modelItem = item && 'modelNumber' in item ? item : null;
  return {
    name: strOrEmpty(item?.name),
    symbol: strOrEmpty(unitItem?.symbol ?? modelItem?.modelNumber),
    brandId: strOrEmpty(modelItem?.brandId ?? defaultBrandId),
    mpn: strOrEmpty(modelItem?.mpn),
    barcode: strOrEmpty(modelItem?.barcode),
    gtin: strOrEmpty(modelItem?.gtin),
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
