import { and, asc, count, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import type {
  MasterAttributeOption,
  MasterAttributeValueType,
  MasterConditionalRule,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { categories } from './catalogue-classification.schema.js';
import { categoryAttributes, masterAttributes, masterUnits } from './master-data.schema.js';
import { persistenceError, scopedReadFilter } from './master-data.helpers.js';

export interface MasterAttributeInput {
  name: string;
  slug: string;
  valueType?: MasterAttributeValueType;
  unitId?: string | null;
  allowMultiple?: boolean;
  options?: MasterAttributeOption[];
  conditionalRule?: MasterConditionalRule | null;
}

async function assertUnitAllowed(db: DbExecutor, shopId: string | null, unitId?: string | null) {
  if (!unitId) return;
  const scopeCheck = shopId
    ? scopedReadFilter(masterUnits.shopId, masterUnits.scope, shopId)
    : eq(masterUnits.scope, 'global');
  const [unit] = await db
    .select({ id: masterUnits.id })
    .from(masterUnits)
    .where(and(eq(masterUnits.id, unitId), scopeCheck))
    .limit(1);
  if (!unit) throw persistenceError('UNIT_NOT_FOUND', 'Referenced unit does not exist');
}

export async function createMasterAttribute(
  db: DbExecutor,
  shopId: string | null,
  input: MasterAttributeInput,
) {
  await assertUnitAllowed(db, shopId, input.unitId);
  const scope = shopId ? 'shop' : 'global';
  const visibility = shopId ? 'private' : 'approved_global';
  const [created] = await db
    .insert(masterAttributes)
    .values({
      shopId,
      scope,
      visibility,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      valueType: input.valueType ?? 'text',
      unitId: input.unitId ?? null,
      allowMultiple: input.allowMultiple ?? false,
      options: input.options ?? [],
      conditionalRule: input.conditionalRule ?? null,
    })
    .returning();
  return created;
}

export async function findMasterAttributeById(db: DbExecutor, shopId: string, id: string) {
  const rows = await db
    .select()
    .from(masterAttributes)
    .where(
      and(
        eq(masterAttributes.id, id),
        scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function findMasterAttributeConflict(
  db: DbExecutor,
  shopId: string | null,
  input: { name?: string; slug?: string },
  excludeId?: string,
) {
  const matchConditions = [];
  if (input.slug?.trim()) {
    const normSlug = input.slug.trim().toLowerCase();
    matchConditions.push(eq(sql`lower(btrim(${masterAttributes.slug}))`, normSlug));
  }
  if (input.name?.trim()) {
    const normName = input.name.trim().toLowerCase();
    matchConditions.push(eq(sql`lower(btrim(${masterAttributes.name}))`, normName));
  }
  if (matchConditions.length === 0) return null;

  const scopeCondition = shopId
    ? scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId)
    : eq(masterAttributes.scope, 'global');
  const conditions = [scopeCondition, or(...matchConditions)!];
  if (excludeId) conditions.push(sql`${masterAttributes.id} <> ${excludeId}`);

  const rows = await db
    .select({ id: masterAttributes.id, name: masterAttributes.name, slug: masterAttributes.slug })
    .from(masterAttributes)
    .where(and(...conditions))
    .limit(1);
  return rows[0] ?? null;
}

export async function findMasterAttributeBySlug(
  db: DbExecutor,
  shopId: string | null,
  slug: string,
  excludeId?: string,
) {
  return findMasterAttributeConflict(db, shopId, { slug }, excludeId);
}

export async function listMasterAttributes(
  db: DbExecutor,
  shopId: string,
  params: { q?: string; scope?: 'all' | 'global' | 'shop'; limit?: number; offset?: number },
) {
  const { q, scope = 'all', limit = 50, offset = 0 } = params;
  const conditions = [
    scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId, scope),
  ];
  if (q) {
    const term = `%${q.trim()}%`;
    conditions.push(or(ilike(masterAttributes.name, term), ilike(masterAttributes.slug, term))!);
  }
  const filter = and(...conditions);
  const [items, totalResult] = await Promise.all([
    db
      .select()
      .from(masterAttributes)
      .where(filter)
      .limit(limit)
      .offset(offset)
      .orderBy(masterAttributes.name),
    db.select({ count: count() }).from(masterAttributes).where(filter),
  ]);
  return { items, total: totalResult[0]?.count ?? 0 };
}

export async function updateMasterAttribute(
  db: DbExecutor,
  shopId: string,
  id: string,
  input: Partial<MasterAttributeInput>,
) {
  await assertUnitAllowed(db, shopId, input.unitId);
  const [updated] = await db
    .update(masterAttributes)
    .set({
      ...(input.name ? { name: input.name.trim() } : {}),
      ...(input.slug ? { slug: input.slug.trim().toLowerCase() } : {}),
      ...(input.valueType ? { valueType: input.valueType } : {}),
      ...(input.unitId !== undefined ? { unitId: input.unitId } : {}),
      ...(input.allowMultiple !== undefined ? { allowMultiple: input.allowMultiple } : {}),
      ...(input.options !== undefined ? { options: input.options } : {}),
      ...(input.conditionalRule !== undefined ? { conditionalRule: input.conditionalRule } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(masterAttributes.id, id), eq(masterAttributes.shopId, shopId)))
    .returning();
  return updated ?? null;
}

export async function deleteMasterAttribute(db: DbExecutor, shopId: string, id: string) {
  const deleted = await db
    .delete(masterAttributes)
    .where(and(eq(masterAttributes.id, id), eq(masterAttributes.shopId, shopId)))
    .returning({ id: masterAttributes.id });
  return deleted.length > 0;
}

export async function listCategoryAttributes(db: DbExecutor, shopId: string, categoryId: string) {
  const [cat] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.id, categoryId),
        scopedReadFilter(categories.shopId, categories.scope, shopId),
      ),
    )
    .limit(1);
  if (!cat) return null;

  return db
    .select({
      isRequired: categoryAttributes.isRequired,
      sortOrder: categoryAttributes.sortOrder,
      attribute: masterAttributes,
    })
    .from(categoryAttributes)
    .innerJoin(masterAttributes, eq(categoryAttributes.attributeId, masterAttributes.id))
    .where(
      and(
        eq(categoryAttributes.categoryId, categoryId),
        scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId),
      ),
    )
    .orderBy(asc(categoryAttributes.sortOrder), asc(masterAttributes.name));
}

export async function replaceCategoryAttributes(
  db: DbExecutor,
  shopId: string,
  categoryId: string,
  items: Array<{ attributeId: string; isRequired: boolean; sortOrder: number }>,
) {
  const [cat] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.id, categoryId), eq(categories.shopId, shopId)))
    .limit(1);
  if (!cat) throw persistenceError('CATEGORY_NOT_FOUND', 'Editable shop category not found');

  if (items.length > 0) {
    const attrIds = items.map((i) => i.attributeId);
    const valid = await db
      .select({ id: masterAttributes.id })
      .from(masterAttributes)
      .where(
        and(
          inArray(masterAttributes.id, attrIds),
          scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId),
        ),
      );
    if (valid.length !== new Set(attrIds).size) {
      throw persistenceError('ATTRIBUTE_NOT_FOUND', 'One or more attributes do not exist');
    }
  }

  await db.delete(categoryAttributes).where(eq(categoryAttributes.categoryId, categoryId));
  if (items.length > 0) {
    await db.insert(categoryAttributes).values(
      items.map((item) => ({
        categoryId,
        attributeId: item.attributeId,
        isRequired: item.isRequired,
        sortOrder: item.sortOrder,
      })),
    );
  }
  return listCategoryAttributes(db, shopId, categoryId);
}
