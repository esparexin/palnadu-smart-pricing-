import { z } from 'zod';
import {
  IdParamSchema,
  MasterAttributeDtoSchema,
  MasterDataEntityTypeSchema,
  MasterModelDtoSchema,
  MasterUnitDtoSchema,
  nullToUndefined,
  omitUndefined,
  type MasterAttributeDto,
  type MasterModelDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import type {
  findMasterAttributeById,
  findMasterModelById,
  findMasterUnitById,
} from '@palnadu/persistence';

export { IdParamSchema };
export const EntityShareParamSchema = z
  .object({
    entityType: MasterDataEntityTypeSchema,
    id: z.string().uuid(),
  })
  .strict();

export function formatMasterUnit(
  u: NonNullable<Awaited<ReturnType<typeof findMasterUnitById>>>,
): MasterUnitDto {
  return MasterUnitDtoSchema.parse({
    id: u.id,
    shopId: u.shopId,
    scope: u.scope,
    visibility: u.visibility,
    canonicalId: u.canonicalId,
    name: u.name,
    symbol: u.symbol,
    slug: u.slug,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  });
}

export function formatMasterModel(
  m: NonNullable<Awaited<ReturnType<typeof findMasterModelById>>>,
): MasterModelDto {
  return MasterModelDtoSchema.parse(
    omitUndefined({
      id: m.id,
      shopId: m.shopId,
      scope: m.scope,
      visibility: m.visibility,
      canonicalId: m.canonicalId,
      brandId: m.brandId,
      categoryId: m.categoryId,
      name: m.name,
      slug: m.slug,
      modelNumber: m.modelNumber,
      mpn: nullToUndefined(m.mpn),
      barcode: nullToUndefined(m.barcode),
      gtin: nullToUndefined(m.gtin),
      createdAt: m.createdAt.toISOString(),
      updatedAt: m.updatedAt.toISOString(),
    }),
  );
}

export function formatMasterAttribute(
  a: NonNullable<Awaited<ReturnType<typeof findMasterAttributeById>>>,
): MasterAttributeDto {
  return MasterAttributeDtoSchema.parse(
    omitUndefined({
      id: a.id,
      shopId: a.shopId,
      scope: a.scope,
      visibility: a.visibility,
      canonicalId: a.canonicalId,
      name: a.name,
      slug: a.slug,
      valueType: a.valueType,
      unitId: a.unitId,
      allowMultiple: a.allowMultiple,
      options: a.options ?? [],
      conditionalRule: a.conditionalRule ?? null,
      minValue: nullToUndefined(a.minValue),
      maxValue: nullToUndefined(a.maxValue),
      stepValue: nullToUndefined(a.stepValue),
      validationRegex: nullToUndefined(a.validationRegex),
      displayGroup: nullToUndefined(a.displayGroup),
      isSearchable: a.isSearchable,
      isFilterable: a.isFilterable,
      isDisplayable: a.isDisplayable,
      schemaVersion: a.schemaVersion,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    }),
  );
}
