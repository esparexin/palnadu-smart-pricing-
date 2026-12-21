import { and, eq, sql } from 'drizzle-orm';
import type { MasterDataEntityType } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { brands, categories } from './catalogue-classification.schema.js';
import { masterAttributes, masterModels, masterUnits } from './master-data.schema.js';

async function resolveGlobalBrandCopy(tx: DbExecutor, source: typeof brands.$inferSelect) {
  const [existing] = await tx
    .select({ id: brands.id })
    .from(brands)
    .where(and(eq(brands.scope, 'global'), eq(sql`lower(btrim(${brands.slug}))`, source.slug)))
    .limit(1);
  if (existing) return existing.id;
  const [created] = await tx
    .insert(brands)
    .values({
      shopId: null,
      scope: 'global',
      visibility: 'approved_global',
      name: source.name,
      slug: source.slug,
      aliases: source.aliases,
    })
    .returning({ id: brands.id });
  return created.id;
}

async function resolveGlobalCategoryCopy(tx: DbExecutor, source: typeof categories.$inferSelect) {
  const [existing] = await tx
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(eq(categories.scope, 'global'), eq(sql`lower(btrim(${categories.slug}))`, source.slug)),
    )
    .limit(1);
  if (existing) return existing.id;
  const [created] = await tx
    .insert(categories)
    .values({
      shopId: null,
      scope: 'global',
      visibility: 'approved_global',
      parentId: null,
      name: source.name,
      slug: source.slug,
    })
    .returning({ id: categories.id });
  return created.id;
}

async function resolveGlobalUnitCopy(tx: DbExecutor, source: typeof masterUnits.$inferSelect) {
  const [existing] = await tx
    .select({ id: masterUnits.id })
    .from(masterUnits)
    .where(
      and(eq(masterUnits.scope, 'global'), eq(sql`lower(btrim(${masterUnits.slug}))`, source.slug)),
    )
    .limit(1);
  if (existing) return existing.id;
  const [created] = await tx
    .insert(masterUnits)
    .values({
      shopId: null,
      scope: 'global',
      visibility: 'approved_global',
      name: source.name,
      symbol: source.symbol,
      slug: source.slug,
    })
    .returning({ id: masterUnits.id });
  return created.id;
}

async function resolveGlobalModelCopy(tx: DbExecutor, source: typeof masterModels.$inferSelect) {
  const [existing] = await tx
    .select({ id: masterModels.id })
    .from(masterModels)
    .where(
      and(
        eq(masterModels.scope, 'global'),
        eq(sql`lower(btrim(${masterModels.slug}))`, source.slug),
      ),
    )
    .limit(1);
  if (existing) return existing.id;

  let globalBrandId: string | null = null;
  if (source.brandId) {
    const [b] = await tx.select().from(brands).where(eq(brands.id, source.brandId)).limit(1);
    if (b?.scope === 'global') globalBrandId = b.id;
    else if (b?.canonicalId) globalBrandId = b.canonicalId;
  }
  const [created] = await tx
    .insert(masterModels)
    .values({
      shopId: null,
      scope: 'global',
      visibility: 'approved_global',
      brandId: globalBrandId,
      categoryId: null,
      name: source.name,
      slug: source.slug,
      modelNumber: source.modelNumber,
      mpn: source.mpn,
      barcode: source.barcode,
      gtin: source.gtin,
    })
    .returning({ id: masterModels.id });
  return created.id;
}

async function resolveGlobalAttributeCopy(
  tx: DbExecutor,
  source: typeof masterAttributes.$inferSelect,
) {
  const [existing] = await tx
    .select({ id: masterAttributes.id })
    .from(masterAttributes)
    .where(
      and(
        eq(masterAttributes.scope, 'global'),
        eq(sql`lower(btrim(${masterAttributes.slug}))`, source.slug),
      ),
    )
    .limit(1);
  if (existing) return existing.id;

  let globalUnitId: string | null = null;
  if (source.unitId) {
    const [u] = await tx
      .select()
      .from(masterUnits)
      .where(eq(masterUnits.id, source.unitId))
      .limit(1);
    if (u?.scope === 'global') globalUnitId = u.id;
    else if (u?.canonicalId) globalUnitId = u.canonicalId;
  }
  const [created] = await tx
    .insert(masterAttributes)
    .values({
      shopId: null,
      scope: 'global',
      visibility: 'approved_global',
      name: source.name,
      slug: source.slug,
      valueType: source.valueType,
      unitId: globalUnitId,
      allowMultiple: source.allowMultiple,
      options: source.options,
      conditionalRule: source.conditionalRule,
      minValue: source.minValue,
      maxValue: source.maxValue,
      stepValue: source.stepValue,
      validationRegex: source.validationRegex,
      displayGroup: source.displayGroup,
      isSearchable: source.isSearchable,
      isFilterable: source.isFilterable,
      isDisplayable: source.isDisplayable,
      schemaVersion: source.schemaVersion,
    })
    .returning({ id: masterAttributes.id });
  return created.id;
}

export async function resolveGlobalCopy(
  tx: DbExecutor,
  entityType: MasterDataEntityType,
  source: unknown,
): Promise<string> {
  switch (entityType) {
    case 'brand':
      return resolveGlobalBrandCopy(tx, source as typeof brands.$inferSelect);
    case 'category':
      return resolveGlobalCategoryCopy(tx, source as typeof categories.$inferSelect);
    case 'unit':
      return resolveGlobalUnitCopy(tx, source as typeof masterUnits.$inferSelect);
    case 'model':
      return resolveGlobalModelCopy(tx, source as typeof masterModels.$inferSelect);
    case 'attribute':
      return resolveGlobalAttributeCopy(tx, source as typeof masterAttributes.$inferSelect);
  }
}
