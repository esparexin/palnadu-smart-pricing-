import { and, eq, inArray } from 'drizzle-orm';
import type { TemplateFieldInput } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { categories } from './catalogue-classification.schema.js';
import { categoryTemplateAssignments, productFormTemplateFields } from './form-templates.schema.js';
import { masterAttributes, masterUnits } from './master-data.schema.js';
import { persistenceError, scopedReadFilter } from './master-data.helpers.js';

export async function assertTemplateRefsAllowed(
  db: DbExecutor,
  shopId: string | null,
  fields?: readonly TemplateFieldInput[],
  categoryIds?: readonly string[],
) {
  if (fields?.length) {
    const attrIds = fields.map((f) => f.attributeId);
    const attrScope = shopId
      ? scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId)
      : eq(masterAttributes.scope, 'global');
    const validAttrs = await db
      .select({ id: masterAttributes.id })
      .from(masterAttributes)
      .where(and(inArray(masterAttributes.id, attrIds), attrScope));
    if (validAttrs.length !== new Set(attrIds).size) {
      throw persistenceError('ATTRIBUTE_NOT_FOUND', 'One or more attributes do not exist');
    }

    const unitIds = Array.from(
      new Set(fields.map((f) => f.unitIdOverride).filter((u): u is string => Boolean(u))),
    );
    if (unitIds.length > 0) {
      const unitScope = shopId
        ? scopedReadFilter(masterUnits.shopId, masterUnits.scope, shopId)
        : eq(masterUnits.scope, 'global');
      const validUnits = await db
        .select({ id: masterUnits.id })
        .from(masterUnits)
        .where(and(inArray(masterUnits.id, unitIds), unitScope));
      if (validUnits.length !== unitIds.length) {
        throw persistenceError('UNIT_NOT_FOUND', 'One or more override units do not exist');
      }
    }
  }

  if (categoryIds?.length) {
    const catScope = shopId
      ? scopedReadFilter(categories.shopId, categories.scope, shopId)
      : eq(categories.scope, 'global');
    const validCats = await db
      .select({ id: categories.id })
      .from(categories)
      .where(and(inArray(categories.id, [...categoryIds]), catScope));
    if (validCats.length !== new Set(categoryIds).size) {
      throw persistenceError('CATEGORY_NOT_FOUND', 'One or more categories do not exist');
    }
  }
}

export async function replaceTemplateFields(
  tx: DbExecutor,
  templateId: string,
  fields: readonly TemplateFieldInput[],
) {
  await tx
    .delete(productFormTemplateFields)
    .where(eq(productFormTemplateFields.templateId, templateId));
  if (fields.length === 0) return;
  await tx.insert(productFormTemplateFields).values(
    fields.map((f, idx) => ({
      templateId,
      attributeId: f.attributeId,
      section: f.section ?? 'essential',
      isRequired: f.isRequired ?? false,
      sortOrder: f.sortOrder ?? idx,
      defaultValue: f.defaultValue ?? null,
      labelOverride: f.labelOverride?.trim() || null,
      unitIdOverride: f.unitIdOverride ?? null,
      optionsOverride: f.optionsOverride ?? null,
      conditionalRuleOverride: f.conditionalRuleOverride ?? null,
      isVariantOption: f.isVariantOption ?? false,
    })),
  );
}

export async function replaceTemplateCategoryAssignments(
  tx: DbExecutor,
  shopId: string | null,
  templateId: string,
  categoryIds: readonly string[],
) {
  const scope = shopId ? 'shop' : 'global';
  const ownerFilter = shopId
    ? and(
        eq(categoryTemplateAssignments.shopId, shopId),
        eq(categoryTemplateAssignments.templateId, templateId),
      )
    : and(
        eq(categoryTemplateAssignments.scope, 'global'),
        eq(categoryTemplateAssignments.templateId, templateId),
      );
  await tx.delete(categoryTemplateAssignments).where(ownerFilter);

  const uniqueCatIds = Array.from(new Set(categoryIds));
  if (uniqueCatIds.length === 0) return;

  for (const categoryId of uniqueCatIds) {
    await tx
      .delete(categoryTemplateAssignments)
      .where(
        shopId
          ? and(
              eq(categoryTemplateAssignments.shopId, shopId),
              eq(categoryTemplateAssignments.categoryId, categoryId),
            )
          : and(
              eq(categoryTemplateAssignments.scope, 'global'),
              eq(categoryTemplateAssignments.categoryId, categoryId),
            ),
      );
  }

  await tx.insert(categoryTemplateAssignments).values(
    uniqueCatIds.map((categoryId) => ({
      shopId,
      scope,
      categoryId,
      templateId,
    })),
  );
}
