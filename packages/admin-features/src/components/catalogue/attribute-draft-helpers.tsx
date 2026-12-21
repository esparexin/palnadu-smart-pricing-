import {
  isSafeValidationRegex,
  parseAttributeOptionsCsv,
  slugify,
  validateSlug,
  type MasterAttributeCreate,
  type MasterAttributeDto,
  type MasterAttributeValueType,
  type MasterConditionalRule,
} from '@palnadu/contracts';

export interface AttributeDraft {
  name: string;
  valueType: MasterAttributeValueType;
  unitId: string;
  optionsCsv: string;
  conditionalRule?: MasterConditionalRule | null;
  minValue?: string;
  maxValue?: string;
  stepValue?: string;
  validationRegex?: string;
  displayGroup?: string;
  isSearchable?: boolean;
  isFilterable?: boolean;
  isDisplayable?: boolean;
}

export const EMPTY_ATTRIBUTE_DRAFT: AttributeDraft = {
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

export function findDuplicateAttribute(
  attributes: readonly MasterAttributeDto[],
  rawName: string,
  excludeId?: string,
): MasterAttributeDto | undefined {
  const normName = rawName.trim().toLowerCase();
  const normSlug = slugify(rawName);
  if (!normName && !normSlug) return undefined;
  return attributes.find(
    (attr) =>
      attr.id !== excludeId &&
      (attr.name.trim().toLowerCase() === normName || (normSlug && attr.slug === normSlug)),
  );
}

function parseOptionalNumber(raw?: string): number | null {
  const t = raw?.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}

function validateNumberDraft(draft: AttributeDraft): string | null {
  if (draft.valueType !== 'number') return null;
  const min = parseOptionalNumber(draft.minValue);
  const max = parseOptionalNumber(draft.maxValue);
  const step = parseOptionalNumber(draft.stepValue);
  if (Number.isNaN(min) || Number.isNaN(max) || Number.isNaN(step)) {
    return 'Numeric bounds and step must be valid numbers.';
  }
  if (min !== null && max !== null && min > max) {
    return 'Minimum value cannot exceed maximum value.';
  }
  return step !== null && step <= 0 ? 'Numeric step value must be greater than zero.' : null;
}

export function validateAttributeDraft(
  draft: AttributeDraft,
  existing: readonly MasterAttributeDto[],
  excludeId?: string,
): { error: string | null; duplicate?: MasterAttributeDto } {
  const trimmed = draft.name.trim();
  if (!trimmed) return { error: 'Attribute name is required.' };
  const slug = slugify(trimmed);
  if (validateSlug(slug)) {
    return { error: 'Attribute name must include letters or numbers.' };
  }
  const duplicate = findDuplicateAttribute(existing, trimmed, excludeId);
  if (duplicate) {
    return { error: `"${duplicate.name}" already exists. Reuse it instead.`, duplicate };
  }
  const needsOptions = draft.valueType === 'select' || draft.valueType === 'multi_select';
  if (needsOptions && parseAttributeOptionsCsv(draft.optionsCsv).length === 0) {
    return { error: 'Enter at least one option separated by commas.' };
  }
  const numberErr = validateNumberDraft(draft);
  if (numberErr) return { error: numberErr };
  if (
    draft.valueType === 'text' &&
    draft.validationRegex?.trim() &&
    !isSafeValidationRegex(draft.validationRegex)
  ) {
    return { error: 'Validation regex is invalid or unsafe (avoid nested quantifiers).' };
  }
  return { error: null };
}

function resolveNumericField(valueType: MasterAttributeValueType, raw?: string): number | null {
  if (valueType !== 'number') return null;
  const parsed = parseOptionalNumber(raw);
  return parsed !== null && Number.isNaN(parsed) ? null : parsed;
}

export function toMasterAttributePayload(draft: AttributeDraft): MasterAttributeCreate {
  const trimmed = draft.name.trim();
  const needsOptions = draft.valueType === 'select' || draft.valueType === 'multi_select';
  return {
    name: trimmed,
    slug: slugify(trimmed),
    valueType: draft.valueType,
    unitId: draft.valueType === 'number' && draft.unitId ? draft.unitId : null,
    allowMultiple: draft.valueType === 'multi_select',
    options: needsOptions ? parseAttributeOptionsCsv(draft.optionsCsv) : [],
    minValue: resolveNumericField(draft.valueType, draft.minValue),
    maxValue: resolveNumericField(draft.valueType, draft.maxValue),
    stepValue: resolveNumericField(draft.valueType, draft.stepValue),
    validationRegex: draft.valueType === 'text' ? draft.validationRegex?.trim() || null : null,
    displayGroup: draft.displayGroup?.trim() || null,
    isSearchable: draft.isSearchable ?? true,
    isFilterable: draft.isFilterable ?? true,
    isDisplayable: draft.isDisplayable ?? true,
    ...(draft.conditionalRule !== undefined ? { conditionalRule: draft.conditionalRule } : {}),
  };
}
