import { and, asc, eq, inArray } from 'drizzle-orm';
import {
  collectCategoryBranchIds,
  getCategoryAncestorChain,
  mergeResolvedFieldLists,
  ResolvedProductFormSchema,
  toResolvedFieldFromCategoryAttribute,
  toResolvedFieldFromTemplate,
  type AppliedTemplateSummary,
  type FormTemplateDto,
  type ResolvedProductFieldDto,
  type ResolvedProductForm,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { categories } from './catalogue-classification.schema.js';
import { hydrateFormTemplates, toMasterAttributeDto } from './form-template-hydration.js';
import { categoryTemplateAssignments, productFormTemplates } from './form-templates.schema.js';
import { categoryAttributes, masterAttributes, masterUnits } from './master-data.schema.js';
import { scopedReadFilter } from './master-data.helpers.js';

function mapEffectiveCategoryTemplates(
  assignments: Array<typeof categoryTemplateAssignments.$inferSelect>,
): Map<string, string> {
  const effective = new Map<string, string>();
  for (const a of assignments) {
    if (a.scope === 'global') effective.set(a.categoryId, a.templateId);
  }
  for (const a of assignments) {
    if (a.scope === 'shop') effective.set(a.categoryId, a.templateId);
  }
  return effective;
}

function buildCategoryAttributesMap(
  rows: Array<{
    categoryId: string;
    isRequired: boolean;
    sortOrder: number;
    attribute: typeof masterAttributes.$inferSelect;
  }>,
  unitSymbols: ReadonlyMap<string, string>,
): Map<string, ResolvedProductFieldDto[]> {
  const map = new Map<string, ResolvedProductFieldDto[]>();
  for (const row of rows) {
    const list = map.get(row.categoryId) ?? [];
    list.push(
      toResolvedFieldFromCategoryAttribute(
        {
          attributeId: row.attribute.id,
          isRequired: row.isRequired,
          sortOrder: row.sortOrder,
          attribute: toMasterAttributeDto(row.attribute),
        },
        unitSymbols,
        row.categoryId,
      ),
    );
    map.set(row.categoryId, list);
  }
  return map;
}

function collectBranchResolvedFields(params: {
  categoryIds: readonly string[];
  allCategories: Array<{ id: string; parentId: string | null }>;
  effectiveTplByCategory: ReadonlyMap<string, string>;
  templateById: ReadonlyMap<string, FormTemplateDto>;
  catAttrsMap: ReadonlyMap<string, ResolvedProductFieldDto[]>;
  unitSymbols: ReadonlyMap<string, string>;
}) {
  const appliedTemplates: AppliedTemplateSummary[] = [];
  const seenApplied = new Set<string>();
  const branchFieldLists: ResolvedProductFieldDto[][] = [];

  for (const selectedId of params.categoryIds) {
    const chain = getCategoryAncestorChain(selectedId, params.allCategories);
    const ids = chain.length > 0 ? chain.map((c) => c.id) : [selectedId];
    const branchMap = new Map<string, ResolvedProductFieldDto>();

    for (const catId of ids) {
      const tplId = params.effectiveTplByCategory.get(catId);
      const tpl = tplId ? params.templateById.get(tplId) : undefined;
      if (tpl?.isActive) {
        const key = `${tpl.id}:${catId}`;
        if (!seenApplied.has(key)) {
          seenApplied.add(key);
          appliedTemplates.push({ id: tpl.id, name: tpl.name, slug: tpl.slug, categoryId: catId });
        }
        for (const f of tpl.fields) {
          branchMap.set(f.attributeId, toResolvedFieldFromTemplate(f, params.unitSymbols, catId));
        }
      }
      for (const directField of params.catAttrsMap.get(catId) ?? []) {
        branchMap.set(directField.attributeId, directField);
      }
    }
    branchFieldLists.push(Array.from(branchMap.values()));
  }

  return { appliedTemplates, branchFieldLists };
}

export async function resolveProductForm(
  db: DbExecutor,
  shopId: string,
  params: { categoryIds?: string[]; templateId?: string | null },
): Promise<ResolvedProductForm> {
  const categoryIds = Array.from(new Set(params.categoryIds ?? []));
  const explicitTemplateId = params.templateId ?? null;
  if (categoryIds.length === 0 && !explicitTemplateId) {
    return ResolvedProductFormSchema.parse({ appliedTemplates: [], fields: [] });
  }

  const [allCategories, allUnits] = await Promise.all([
    db
      .select({ id: categories.id, parentId: categories.parentId })
      .from(categories)
      .where(scopedReadFilter(categories.shopId, categories.scope, shopId)),
    db
      .select({ id: masterUnits.id, symbol: masterUnits.symbol })
      .from(masterUnits)
      .where(scopedReadFilter(masterUnits.shopId, masterUnits.scope, shopId)),
  ]);

  const unitSymbols = new Map(allUnits.map((u) => [u.id, u.symbol]));
  const branchIds = collectCategoryBranchIds(categoryIds, allCategories);

  const [assignments, catAttrRows] = await Promise.all([
    branchIds.length > 0
      ? db
          .select()
          .from(categoryTemplateAssignments)
          .where(
            and(
              inArray(categoryTemplateAssignments.categoryId, branchIds),
              scopedReadFilter(
                categoryTemplateAssignments.shopId,
                categoryTemplateAssignments.scope,
                shopId,
              ),
            ),
          )
      : Promise.resolve([]),
    branchIds.length > 0
      ? db
          .select({
            categoryId: categoryAttributes.categoryId,
            isRequired: categoryAttributes.isRequired,
            sortOrder: categoryAttributes.sortOrder,
            attribute: masterAttributes,
          })
          .from(categoryAttributes)
          .innerJoin(masterAttributes, eq(categoryAttributes.attributeId, masterAttributes.id))
          .where(
            and(
              inArray(categoryAttributes.categoryId, branchIds),
              scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId),
            ),
          )
          .orderBy(asc(categoryAttributes.sortOrder), asc(masterAttributes.name))
      : Promise.resolve([]),
  ]);

  const effectiveTplByCategory = mapEffectiveCategoryTemplates(assignments);
  const neededTemplateIds = new Set<string>(effectiveTplByCategory.values());
  if (explicitTemplateId) neededTemplateIds.add(explicitTemplateId);

  const templateRows =
    neededTemplateIds.size > 0
      ? await db
          .select()
          .from(productFormTemplates)
          .where(
            and(
              inArray(productFormTemplates.id, Array.from(neededTemplateIds)),
              scopedReadFilter(productFormTemplates.shopId, productFormTemplates.scope, shopId),
            ),
          )
      : [];

  const hydratedTemplates = await hydrateFormTemplates(db, shopId, templateRows);
  const templateById = new Map(hydratedTemplates.map((t) => [t.id, t]));
  const catAttrsMap = buildCategoryAttributesMap(catAttrRows, unitSymbols);

  const { appliedTemplates, branchFieldLists } = collectBranchResolvedFields({
    categoryIds,
    allCategories,
    effectiveTplByCategory,
    templateById,
    catAttrsMap,
    unitSymbols,
  });

  const explicitTpl = explicitTemplateId ? templateById.get(explicitTemplateId) : undefined;
  if (explicitTpl?.isActive) {
    if (!appliedTemplates.some((t) => t.id === explicitTpl.id)) {
      appliedTemplates.unshift({
        id: explicitTpl.id,
        name: explicitTpl.name,
        slug: explicitTpl.slug,
        categoryId: null,
      });
    }
    branchFieldLists.push(
      explicitTpl.fields.map((f) => toResolvedFieldFromTemplate(f, unitSymbols, null)),
    );
  }

  return ResolvedProductFormSchema.parse({
    appliedTemplates,
    fields: mergeResolvedFieldLists(branchFieldLists),
  });
}
