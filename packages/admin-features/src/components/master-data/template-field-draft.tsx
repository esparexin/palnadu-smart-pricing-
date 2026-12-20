import {
  toResolvedFieldFromTemplate,
  type MasterAttributeDto,
  type MasterAttributeOption,
  type MasterConditionalRule,
  type ResolvedProductFieldDto,
  type TemplateFieldDto,
  type TemplateFieldInput,
  type TemplateFieldSection,
} from '@palnadu/contracts';

export interface TemplateFieldDraft {
  attributeId: string;
  attribute: MasterAttributeDto;
  section: TemplateFieldSection;
  isRequired: boolean;
  defaultValue: unknown | null;
  labelOverride: string | null;
  unitIdOverride: string | null;
  optionsOverride: MasterAttributeOption[] | null;
  conditionalRuleOverride: MasterConditionalRule | null;
  isVariantOption: boolean;
}

export function createFieldDraftFromAttribute(
  attribute: MasterAttributeDto,
  section: TemplateFieldSection = 'essential',
): TemplateFieldDraft {
  return {
    attributeId: attribute.id,
    attribute,
    section,
    isRequired: false,
    defaultValue: null,
    labelOverride: null,
    unitIdOverride: null,
    optionsOverride: null,
    conditionalRuleOverride: null,
    isVariantOption: false,
  };
}

export function toTemplateFieldDraft(field: TemplateFieldDto): TemplateFieldDraft {
  return {
    attributeId: field.attributeId,
    attribute: field.attribute,
    section: field.section,
    isRequired: field.isRequired,
    defaultValue: field.defaultValue ?? null,
    labelOverride: field.labelOverride ?? null,
    unitIdOverride: field.unitIdOverride ?? null,
    optionsOverride: field.optionsOverride ?? null,
    conditionalRuleOverride: field.conditionalRuleOverride ?? null,
    isVariantOption: field.isVariantOption,
  };
}

export function toTemplateFieldInput(draft: TemplateFieldDraft, index: number): TemplateFieldInput {
  return {
    attributeId: draft.attributeId,
    section: draft.section,
    isRequired: draft.isRequired,
    sortOrder: index + 1,
    defaultValue: draft.defaultValue ?? null,
    labelOverride: draft.labelOverride?.trim() || null,
    unitIdOverride: draft.unitIdOverride || null,
    optionsOverride: draft.optionsOverride ?? null,
    conditionalRuleOverride: draft.conditionalRuleOverride ?? null,
    isVariantOption: draft.isVariantOption,
  };
}

export function toResolvedFieldFromDraft(
  draft: TemplateFieldDraft,
  index: number,
  unitSymbols: ReadonlyMap<string, string>,
  templateId = '00000000-0000-0000-0000-000000000000',
): ResolvedProductFieldDto {
  const dto: TemplateFieldDto = {
    id: draft.attributeId,
    templateId,
    attributeId: draft.attributeId,
    section: draft.section,
    isRequired: draft.isRequired,
    sortOrder: index + 1,
    defaultValue: draft.defaultValue ?? null,
    labelOverride: draft.labelOverride?.trim() || null,
    unitIdOverride: draft.unitIdOverride || null,
    optionsOverride: draft.optionsOverride ?? null,
    conditionalRuleOverride: draft.conditionalRuleOverride ?? null,
    isVariantOption: draft.isVariantOption,
    attribute: draft.attribute,
  };
  return toResolvedFieldFromTemplate(dto, unitSymbols, null);
}
