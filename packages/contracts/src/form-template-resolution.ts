import type {
  ResolvedProductFieldDto,
  TemplateFieldDto,
  TemplateFieldSection,
} from './form-templates.js';
import type { CategoryAttributeDto } from './master-data.js';
import { hasSpecValue } from './form-template-validation.js';

export interface CategoryHierarchyNode {
  id: string;
  parentId: string | null;
}

/** Returns [rootAncestor, ..., parent, category] safely without looping on cycles. */
export function getCategoryAncestorChain<T extends CategoryHierarchyNode>(
  categoryId: string,
  categories: readonly T[],
): T[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const chain: T[] = [];
  const visited = new Set<string>();
  let curr = byId.get(categoryId);
  while (curr && !visited.has(curr.id)) {
    visited.add(curr.id);
    chain.unshift(curr);
    curr = curr.parentId ? byId.get(curr.parentId) : undefined;
  }
  return chain;
}

export function collectCategoryBranchIds<T extends CategoryHierarchyNode>(
  selectedCategoryIds: readonly string[],
  categories: readonly T[],
): string[] {
  const ids = new Set<string>();
  for (const id of selectedCategoryIds) {
    const chain = getCategoryAncestorChain(id, categories);
    if (chain.length === 0) ids.add(id);
    else for (const cat of chain) ids.add(cat.id);
  }
  return Array.from(ids);
}

function buildAttributeConstraintMetadata(attr: TemplateFieldDto['attribute']) {
  return {
    minValue: attr.minValue ?? null,
    maxValue: attr.maxValue ?? null,
    stepValue: attr.stepValue ?? null,
    validationRegex: attr.validationRegex ?? null,
    displayGroup: attr.displayGroup ?? null,
    isSearchable: attr.isSearchable ?? true,
    isFilterable: attr.isFilterable ?? true,
    isDisplayable: attr.isDisplayable ?? true,
    schemaVersion: attr.schemaVersion ?? 1,
  };
}

export function toResolvedFieldFromTemplate(
  field: TemplateFieldDto,
  unitSymbols: ReadonlyMap<string, string>,
  categoryId: string | null,
): ResolvedProductFieldDto {
  const attr = field.attribute;
  const effectiveUnitId = field.unitIdOverride ?? attr.unitId ?? null;

  return {
    attributeId: attr.id,
    slug: attr.slug,
    name: field.labelOverride ?? attr.name,
    valueType: attr.valueType,
    unitId: effectiveUnitId,
    unitSymbol: effectiveUnitId ? (unitSymbols.get(effectiveUnitId) ?? null) : null,
    options: field.optionsOverride ?? attr.options,
    conditionalRule: field.conditionalRuleOverride ?? attr.conditionalRule ?? null,
    isRequired: field.isRequired,
    section: field.section,
    sortOrder: field.sortOrder,
    defaultValue: field.defaultValue ?? null,
    isVariantOption: field.isVariantOption,
    source: 'template',
    sourceTemplateId: field.templateId,
    sourceCategoryId: categoryId,
    ...buildAttributeConstraintMetadata(attr),
  };
}

export function toResolvedFieldFromCategoryAttribute(
  entry: CategoryAttributeDto,
  unitSymbols: ReadonlyMap<string, string>,
  categoryId: string,
  section: TemplateFieldSection = 'essential',
): ResolvedProductFieldDto {
  const attr = entry.attribute;
  const unitId = attr.unitId ?? null;
  return {
    attributeId: attr.id,
    slug: attr.slug,
    name: attr.name,
    valueType: attr.valueType,
    unitId,
    unitSymbol: unitId ? (unitSymbols.get(unitId) ?? null) : null,
    options: attr.options,
    conditionalRule: attr.conditionalRule ?? null,
    isRequired: entry.isRequired,
    section,
    sortOrder: entry.sortOrder,
    defaultValue: null,
    isVariantOption: false,
    source: 'category',
    sourceTemplateId: null,
    sourceCategoryId: categoryId,
    ...buildAttributeConstraintMetadata(attr),
  };
}

export function mergeResolvedFieldLists(
  lists: readonly (readonly ResolvedProductFieldDto[])[],
): ResolvedProductFieldDto[] {
  const map = new Map<string, ResolvedProductFieldDto>();
  for (const list of lists) {
    for (const item of list) {
      const existing = map.get(item.attributeId);
      if (!existing) {
        map.set(item.attributeId, { ...item });
      } else {
        existing.isRequired = existing.isRequired || item.isRequired;
        existing.sortOrder = Math.min(existing.sortOrder, item.sortOrder);
        if (existing.section === 'additional' && item.section === 'essential') {
          existing.section = 'essential';
        }
        if (!existing.isVariantOption && item.isVariantOption) {
          existing.isVariantOption = true;
        }
        if (!hasSpecValue(existing.defaultValue) && hasSpecValue(item.defaultValue)) {
          existing.defaultValue = item.defaultValue;
        }
      }
    }
  }
  return Array.from(map.values()).sort(
    (a, b) =>
      (a.section === b.section ? 0 : a.section === 'essential' ? -1 : 1) ||
      a.sortOrder - b.sortOrder ||
      a.name.localeCompare(b.name),
  );
}
