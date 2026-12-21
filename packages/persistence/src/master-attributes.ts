import { and, count, eq, ilike, or, sql } from 'drizzle-orm';
import { omitUndefined } from '@palnadu/contracts';
import type {
  MasterAttributeOption,
  MasterAttributeValueType,
  MasterConditionalRule,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { masterAttributes, masterUnits } from './master-data.schema.js';
import { persistenceError, scopedReadFilter } from './master-data.helpers.js';

export * from './category-attributes.js';

export interface MasterAttributeInput {
  name: string;
  slug: string;
  valueType?: MasterAttributeValueType;
  unitId?: string | null;
  allowMultiple?: boolean;
  options?: MasterAttributeOption[];
  conditionalRule?: MasterConditionalRule | null;
  minValue?: number | null;
  maxValue?: number | null;
  stepValue?: number | null;
  validationRegex?: string | null;
  displayGroup?: string | null;
  isSearchable?: boolean;
  isFilterable?: boolean;
  isDisplayable?: boolean;
  schemaVersion?: number;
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

function buildAttributePatch(input: Partial<MasterAttributeInput>) {
  return omitUndefined({
    name: input.name ? input.name.trim() : undefined,
    slug: input.slug ? input.slug.trim().toLowerCase() : undefined,
    valueType: input.valueType,
    unitId: input.unitId,
    allowMultiple: input.allowMultiple,
    options: input.options,
    conditionalRule: input.conditionalRule,
    minValue: input.minValue,
    maxValue: input.maxValue,
    stepValue: input.stepValue,
    validationRegex: input.validationRegex,
    displayGroup: input.displayGroup,
    isSearchable: input.isSearchable,
    isFilterable: input.isFilterable,
    isDisplayable: input.isDisplayable,
    schemaVersion: input.schemaVersion,
  });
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
      ...buildAttributePatch(input),
      shopId,
      scope,
      visibility,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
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
      ...buildAttributePatch(input),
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
