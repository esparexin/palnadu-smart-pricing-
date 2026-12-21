import { z } from 'zod';
import {
  calculatePricing,
  IdParamSchema,
  type AdminProductUpdate,
  type PricingDiscountType,
} from '@palnadu/contracts';
import {
  findBrandById,
  findCategoryById,
  findFormTemplateById,
  findMasterModelById,
  findMasterUnitById,
  listVariantsByProductId,
  resolveEffectivePricing,
  type DatabaseClient,
  type findProductById,
  type VariantPricingOverride,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import {
  formatAdminBrand,
  formatAdminCategory,
  formatBrand,
  formatCategory,
  toImageDto,
  toProductDetailDto,
  toProductListItemDto,
  toVariantDto,
} from './catalogue-formatters.js';

export {
  formatAdminBrand,
  formatAdminCategory,
  formatBrand,
  formatCategory,
  toImageDto,
  toProductDetailDto,
  toProductListItemDto,
  toVariantDto,
};

export async function missingProductReference(
  db: DatabaseClient['db'],
  shopId: string,
  {
    brandId,
    categoryIds,
    templateId,
    modelId,
    unitId,
    compatibleModelIds,
  }: Pick<
    AdminProductUpdate,
    'brandId' | 'categoryIds' | 'templateId' | 'modelId' | 'unitId' | 'compatibleModelIds'
  >,
  requestId: string,
) {
  if (brandId && !(await findBrandById(db, shopId, brandId))) {
    return errorResponse('BRAND_NOT_FOUND', 'Brand not found', requestId);
  }
  for (const id of categoryIds ?? []) {
    if (!(await findCategoryById(db, shopId, id))) {
      return errorResponse('CATEGORY_NOT_FOUND', `Category ${id} not found`, requestId);
    }
  }
  if (templateId && !(await findFormTemplateById(db, shopId, templateId))) {
    return errorResponse('TEMPLATE_NOT_FOUND', 'Form template not found', requestId);
  }
  if (modelId && !(await findMasterModelById(db, shopId, modelId))) {
    return errorResponse('MODEL_NOT_FOUND', 'Model not found', requestId);
  }
  if (unitId && !(await findMasterUnitById(db, shopId, unitId))) {
    return errorResponse('UNIT_NOT_FOUND', 'Unit not found', requestId);
  }
  for (const compatId of compatibleModelIds ?? []) {
    if (!(await findMasterModelById(db, shopId, compatId))) {
      return errorResponse('MODEL_NOT_FOUND', `Compatible model ${compatId} not found`, requestId);
    }
  }
  return null;
}

export function validateProductAndVariantsPricing(
  base: {
    mrpPaise: number;
    offerPricePaise: number;
    discountType: PricingDiscountType;
    discountValue: number;
  },
  variants: VariantPricingOverride[],
): string | null {
  try {
    calculatePricing({ ...base, quantity: 1 });
    for (const variant of variants) {
      resolveEffectivePricing(base, variant);
    }
    return null;
  } catch (err: unknown) {
    if (
      err instanceof Error &&
      'issues' in err &&
      Array.isArray((err as { issues: { message: string }[] }).issues)
    ) {
      return (err as { issues: { message: string }[] }).issues[0]?.message ?? 'Invalid pricing';
    }
    return err instanceof Error ? err.message : 'Invalid pricing';
  }
}

export async function validateProductPatchPricing(
  db: DatabaseClient['db'],
  shopId: string,
  id: string,
  existing: NonNullable<Awaited<ReturnType<typeof findProductById>>>,
  data: Pick<AdminProductUpdate, 'mrpPaise' | 'offerPricePaise' | 'discountType' | 'discountValue'>,
): Promise<string | null> {
  const mergedBase = {
    mrpPaise: data.mrpPaise ?? existing.mrpPaise,
    offerPricePaise: data.offerPricePaise ?? existing.offerPricePaise,
    discountType: (data.discountType ?? existing.discountType) as PricingDiscountType,
    discountValue: data.discountValue ?? existing.discountValue,
  };
  const variants = await listVariantsByProductId(db, shopId, id);
  return validateProductAndVariantsPricing(
    mergedBase,
    variants.map((v) => ({
      mrpPaise: v.mrpPaise,
      offerPricePaise: v.offerPricePaise,
      discountType: v.discountType as PricingDiscountType | null,
      discountValue: v.discountValue,
    })),
  );
}

export function mapUniqueConstraintError(err: unknown, requestId: string) {
  const pgErr = err as {
    code?: string;
    constraint_name?: string;
    cause?: { code?: string; constraint_name?: string };
  };
  const code = pgErr.code ?? pgErr.cause?.code;
  if (code !== '23505') return null;
  const constraint = pgErr.constraint_name ?? pgErr.cause?.constraint_name ?? '';
  if (constraint.includes('mpn')) {
    return errorResponse('DUPLICATE_MPN', 'Manufacturer part number already exists', requestId);
  }
  if (constraint.includes('sku')) {
    return errorResponse('DUPLICATE_SKU', 'SKU already exists', requestId);
  }
  return errorResponse('DUPLICATE_RECORD', 'Record already exists', requestId);
}

export { IdParamSchema };
export const ProductIdParamSchema = z.object({ productId: z.string().uuid() }).strict();
export const VariantIdParamSchema = z
  .object({ productId: z.string().uuid(), id: z.string().uuid() })
  .strict();
