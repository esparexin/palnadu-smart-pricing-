import { and, asc, count, eq, ilike, inArray, or } from 'drizzle-orm';
import {
  FormTemplateDtoSchema,
  MasterAttributeDtoSchema,
  nullToUndefined,
  omitUndefined,
  type FormTemplateDto,
  type MasterAttributeDto,
  type MasterDataScope,
  type MasterDataVisibility,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import {
  categoryTemplateAssignments,
  productFormTemplateFields,
  productFormTemplates,
} from './form-templates.schema.js';
import { masterAttributes } from './master-data.schema.js';
import { scopedReadFilter } from './master-data.helpers.js';

export function toMasterAttributeDto(
  row: typeof masterAttributes.$inferSelect,
): MasterAttributeDto {
  return MasterAttributeDtoSchema.parse(
    omitUndefined({
      id: row.id,
      shopId: row.shopId,
      scope: row.scope as MasterDataScope,
      visibility: row.visibility as MasterDataVisibility,
      canonicalId: row.canonicalId,
      name: row.name,
      slug: row.slug,
      valueType: row.valueType as MasterAttributeDto['valueType'],
      unitId: row.unitId,
      allowMultiple: row.allowMultiple,
      options: row.options ?? [],
      conditionalRule: row.conditionalRule ?? null,
      minValue: nullToUndefined(row.minValue),
      maxValue: nullToUndefined(row.maxValue),
      stepValue: nullToUndefined(row.stepValue),
      validationRegex: nullToUndefined(row.validationRegex),
      displayGroup: nullToUndefined(row.displayGroup),
      isSearchable: row.isSearchable,
      isFilterable: row.isFilterable,
      isDisplayable: row.isDisplayable,
      schemaVersion: row.schemaVersion,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    }),
  );
}

function groupEffectiveCategories(
  assignments: Array<typeof categoryTemplateAssignments.$inferSelect>,
): Map<string, string[]> {
  const effectiveCategoryToTemplate = new Map<string, string>();
  for (const a of assignments) {
    if (a.scope === 'global') effectiveCategoryToTemplate.set(a.categoryId, a.templateId);
  }
  for (const a of assignments) {
    if (a.scope === 'shop') effectiveCategoryToTemplate.set(a.categoryId, a.templateId);
  }
  const categoriesByTemplate = new Map<string, string[]>();
  for (const [categoryId, tplId] of effectiveCategoryToTemplate.entries()) {
    const list = categoriesByTemplate.get(tplId) ?? [];
    list.push(categoryId);
    categoriesByTemplate.set(tplId, list);
  }
  return categoriesByTemplate;
}

function groupFieldsByTemplate(
  fieldRows: Array<{
    field: typeof productFormTemplateFields.$inferSelect;
    attribute: typeof masterAttributes.$inferSelect;
  }>,
): Map<string, FormTemplateDto['fields']> {
  const fieldsByTemplate = new Map<string, FormTemplateDto['fields']>();
  for (const { field, attribute } of fieldRows) {
    const list = fieldsByTemplate.get(field.templateId) ?? [];
    list.push({
      id: field.id,
      templateId: field.templateId,
      attributeId: field.attributeId,
      section: field.section,
      isRequired: field.isRequired,
      sortOrder: field.sortOrder,
      defaultValue: field.defaultValue ?? null,
      labelOverride: field.labelOverride ?? null,
      unitIdOverride: field.unitIdOverride ?? null,
      optionsOverride: field.optionsOverride ?? null,
      conditionalRuleOverride: field.conditionalRuleOverride ?? null,
      isVariantOption: field.isVariantOption,
      attribute: toMasterAttributeDto(attribute),
    });
    fieldsByTemplate.set(field.templateId, list);
  }
  return fieldsByTemplate;
}

export async function hydrateFormTemplates(
  db: DbExecutor,
  shopId: string | null,
  rows: Array<typeof productFormTemplates.$inferSelect>,
): Promise<FormTemplateDto[]> {
  if (rows.length === 0) return [];
  const templateIds = rows.map((r) => r.id);

  const [fieldRows, assignmentRows] = await Promise.all([
    db
      .select({ field: productFormTemplateFields, attribute: masterAttributes })
      .from(productFormTemplateFields)
      .innerJoin(masterAttributes, eq(productFormTemplateFields.attributeId, masterAttributes.id))
      .where(inArray(productFormTemplateFields.templateId, templateIds))
      .orderBy(asc(productFormTemplateFields.sortOrder), asc(masterAttributes.name)),
    db
      .select()
      .from(categoryTemplateAssignments)
      .where(
        shopId
          ? scopedReadFilter(
              categoryTemplateAssignments.shopId,
              categoryTemplateAssignments.scope,
              shopId,
            )
          : eq(categoryTemplateAssignments.scope, 'global'),
      ),
  ]);

  const categoriesByTemplate = groupEffectiveCategories(assignmentRows);
  const fieldsByTemplate = groupFieldsByTemplate(fieldRows);

  return rows.map((tpl) =>
    FormTemplateDtoSchema.parse({
      id: tpl.id,
      shopId: tpl.shopId,
      scope: tpl.scope,
      visibility: tpl.visibility,
      sourceTemplateId: tpl.sourceTemplateId,
      name: tpl.name,
      slug: tpl.slug,
      description: tpl.description ?? null,
      isActive: tpl.isActive,
      schemaVersion: tpl.schemaVersion,
      fields: fieldsByTemplate.get(tpl.id) ?? [],
      assignedCategoryIds: categoriesByTemplate.get(tpl.id) ?? [],
      createdAt: tpl.createdAt.toISOString(),
      updatedAt: tpl.updatedAt.toISOString(),
    }),
  );
}

export async function findFormTemplateById(
  db: DbExecutor,
  shopId: string | null,
  id: string,
): Promise<FormTemplateDto | null> {
  const scopeFilter = shopId
    ? scopedReadFilter(productFormTemplates.shopId, productFormTemplates.scope, shopId)
    : eq(productFormTemplates.scope, 'global');
  const rows = await db
    .select()
    .from(productFormTemplates)
    .where(and(eq(productFormTemplates.id, id), scopeFilter))
    .limit(1);
  if (!rows[0]) return null;
  const hydrated = await hydrateFormTemplates(db, shopId, rows);
  return hydrated[0] ?? null;
}

export async function listFormTemplates(
  db: DbExecutor,
  shopId: string,
  params: { q?: string; scope?: 'all' | 'global' | 'shop'; limit?: number; offset?: number },
) {
  const { q, scope = 'all', limit = 50, offset = 0 } = params;
  const conditions = [
    scopedReadFilter(productFormTemplates.shopId, productFormTemplates.scope, shopId, scope),
  ];
  if (q) {
    const term = `%${q.trim()}%`;
    conditions.push(
      or(ilike(productFormTemplates.name, term), ilike(productFormTemplates.slug, term))!,
    );
  }
  const filter = and(...conditions);
  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(productFormTemplates)
      .where(filter)
      .limit(limit)
      .offset(offset)
      .orderBy(asc(productFormTemplates.scope), asc(productFormTemplates.name)),
    db.select({ count: count() }).from(productFormTemplates).where(filter),
  ]);
  const items = await hydrateFormTemplates(db, shopId, rows);
  return { items, total: totalResult[0]?.count ?? 0 };
}
