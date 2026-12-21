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
  if (
    (draft.valueType === 'select' || draft.valueType === 'multi_select') &&
    parseAttributeOptionsCsv(draft.optionsCsv).length === 0
  ) {
    return { error: 'Enter at least one option separated by commas.' };
  }
  if (draft.valueType === 'number') {
    const min = parseOptionalNumber(draft.minValue);
    const max = parseOptionalNumber(draft.maxValue);
    const step = parseOptionalNumber(draft.stepValue);
    if (Number.isNaN(min) || Number.isNaN(max) || Number.isNaN(step)) {
      return { error: 'Numeric bounds and step must be valid numbers.' };
    }
    if (min !== null && max !== null && min > max) {
      return { error: 'Minimum value cannot exceed maximum value.' };
    }
    if (step !== null && step <= 0) {
      return { error: 'Numeric step value must be greater than zero.' };
    }
  }
  if (draft.valueType === 'text' && draft.validationRegex?.trim()) {
    if (!isSafeValidationRegex(draft.validationRegex)) {
      return { error: 'Validation regex is invalid or unsafe (avoid nested quantifiers).' };
    }
  }
  return { error: null };
}

export function toMasterAttributePayload(draft: AttributeDraft): MasterAttributeCreate {
  const trimmed = draft.name.trim();
  const needsOptions = draft.valueType === 'select' || draft.valueType === 'multi_select';
  const minValue = draft.valueType === 'number' ? parseOptionalNumber(draft.minValue) : null;
  const maxValue = draft.valueType === 'number' ? parseOptionalNumber(draft.maxValue) : null;
  const stepValue = draft.valueType === 'number' ? parseOptionalNumber(draft.stepValue) : null;

  return {
    name: trimmed,
    slug: slugify(trimmed),
    valueType: draft.valueType,
    unitId: draft.valueType === 'number' && draft.unitId ? draft.unitId : null,
    allowMultiple: draft.valueType === 'multi_select',
    options: needsOptions ? parseAttributeOptionsCsv(draft.optionsCsv) : [],
    minValue: Number.isNaN(minValue) ? null : minValue,
    maxValue: Number.isNaN(maxValue) ? null : maxValue,
    stepValue: Number.isNaN(stepValue) ? null : stepValue,
    validationRegex: draft.valueType === 'text' ? draft.validationRegex?.trim() || null : null,
    displayGroup: draft.displayGroup?.trim() || null,
    isSearchable: draft.isSearchable ?? true,
    isFilterable: draft.isFilterable ?? true,
    isDisplayable: draft.isDisplayable ?? true,
    ...(draft.conditionalRule !== undefined ? { conditionalRule: draft.conditionalRule } : {}),
  };
}
