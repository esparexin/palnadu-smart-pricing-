import { z } from 'zod';
import { MasterDataEntityTypeSchema } from '@palnadu/contracts';
import type {
  findMasterAttributeById,
  findMasterModelById,
  findMasterUnitById,
} from '@palnadu/persistence';

export const IdParamSchema = z.object({ id: z.string().uuid() }).strict();
export const EntityShareParamSchema = z
  .object({
    entityType: MasterDataEntityTypeSchema,
    id: z.string().uuid(),
  })
  .strict();

export function formatMasterUnit(u: NonNullable<Awaited<ReturnType<typeof findMasterUnitById>>>) {
  return {
    id: u.id,
    shopId: u.shopId,
    scope: u.scope as 'global' | 'shop',
    visibility: u.visibility as 'private' | 'shared_pending' | 'approved_global',
    canonicalId: u.canonicalId,
    name: u.name,
    symbol: u.symbol,
    slug: u.slug,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  };
}

export function formatMasterModel(m: NonNullable<Awaited<ReturnType<typeof findMasterModelById>>>) {
  return {
    id: m.id,
    shopId: m.shopId,
    scope: m.scope as 'global' | 'shop',
    visibility: m.visibility as 'private' | 'shared_pending' | 'approved_global',
    canonicalId: m.canonicalId,
    brandId: m.brandId,
    categoryId: m.categoryId,
    name: m.name,
    slug: m.slug,
    modelNumber: m.modelNumber,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

export function formatMasterAttribute(
  a: NonNullable<Awaited<ReturnType<typeof findMasterAttributeById>>>,
) {
  return {
    id: a.id,
    shopId: a.shopId,
    scope: a.scope as 'global' | 'shop',
    visibility: a.visibility as 'private' | 'shared_pending' | 'approved_global',
    canonicalId: a.canonicalId,
    name: a.name,
    slug: a.slug,
    valueType: a.valueType as 'text' | 'number' | 'boolean' | 'select' | 'multi_select',
    unitId: a.unitId,
    allowMultiple: a.allowMultiple,
    options: a.options ?? [],
    conditionalRule: a.conditionalRule ?? null,
    createdAt: a.createdAt.toISOString(),
    updatedAt: a.updatedAt.toISOString(),
  };
}
