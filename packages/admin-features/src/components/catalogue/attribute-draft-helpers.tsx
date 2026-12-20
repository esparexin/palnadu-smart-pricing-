import {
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
}

export const EMPTY_ATTRIBUTE_DRAFT: AttributeDraft = {
  name: '',
  valueType: 'text',
  unitId: '',
  optionsCsv: '',
  conditionalRule: null,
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
  return { error: null };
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
    ...(draft.conditionalRule !== undefined ? { conditionalRule: draft.conditionalRule } : {}),
  };
}
