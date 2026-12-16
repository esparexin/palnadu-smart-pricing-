import { z } from 'zod';
import {
  calculatePricing,
  type AdminProductDetailResponse,
  type AdminProductListItem,
  type AdminProductUpdate,
  type ImageResponse,
  type PricingDiscountType,
  type RelationshipResponse,
  type VariantResponse,
} from '@palnadu/contracts';
import {
  findBrandById,
  findCategoryById,
  listVariantsByProductId,
  resolveEffectivePricing,
  type DatabaseClient,
  type fetchProductDetail,
  type findProductById,
  type findProductImageById,
  type findVariantById,
  type VariantPricingOverride,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';

export async function missingProductReference(
  db: DatabaseClient['db'],
  shopId: string,
  { brandId, categoryIds }: Pick<AdminProductUpdate, 'brandId' | 'categoryIds'>,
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

export const IdParamSchema = z.object({ id: z.string().uuid() }).strict();
export const ProductIdParamSchema = z.object({ productId: z.string().uuid() }).strict();
export const VariantIdParamSchema = z
  .object({ productId: z.string().uuid(), id: z.string().uuid() })
  .strict();

export function toProductListItemDto(
  p: NonNullable<Awaited<ReturnType<typeof findProductById>>>,
): AdminProductListItem {
  return {
    id: p.id,
    brandId: p.brandId,
    name: p.name,
    slug: p.slug,
    model: p.model,
    unit: p.unit,
    status: p.status as AdminProductListItem['status'],
    mrpPaise: p.mrpPaise,
    offerPricePaise: p.offerPricePaise,
    discountType: p.discountType as AdminProductListItem['discountType'],
    discountValue: p.discountValue,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export function formatCategory(c: NonNullable<Awaited<ReturnType<typeof findCategoryById>>>) {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    parentId: c.parentId,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export function formatBrand(b: {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: b.id,
    name: b.name,
    slug: b.slug,
    createdAt: b.createdAt.toISOString(),
    updatedAt: b.updatedAt.toISOString(),
  };
}

export function toVariantDto(
  v: NonNullable<Awaited<ReturnType<typeof findVariantById>>>,
): VariantResponse {
  return {
    id: v.id,
    productId: v.productId,
    sku: v.sku,
    model: v.model,
    options: v.options,
    mrpPaise: v.mrpPaise,
    offerPricePaise: v.offerPricePaise,
    discountType: v.discountType as VariantResponse['discountType'],
    discountValue: v.discountValue,
    createdAt: v.createdAt.toISOString(),
    updatedAt: v.updatedAt.toISOString(),
  };
}

export function toImageDto(
  img: NonNullable<Awaited<ReturnType<typeof findProductImageById>>>,
): ImageResponse {
  return {
    id: img.id,
    productId: img.productId,
    variantId: img.variantId,
    url: img.url,
    altText: img.altText,
    sortOrder: img.sortOrder,
    isPrimary: img.isPrimary,
    rightsStatus: img.rightsStatus as ImageResponse['rightsStatus'],
    createdAt: img.createdAt.toISOString(),
  };
}

export function toProductDetailDto(
  p: NonNullable<Awaited<ReturnType<typeof fetchProductDetail>>>,
): AdminProductDetailResponse {
  return {
    id: p.id,
    brandId: p.brandId,
    name: p.name,
    slug: p.slug,
    model: p.model,
    description: p.description,
    unit: p.unit,
    specifications: p.specifications,
    status: p.status as AdminProductDetailResponse['status'],
    mrpPaise: p.mrpPaise,
    offerPricePaise: p.offerPricePaise,
    discountType: p.discountType as AdminProductDetailResponse['discountType'],
    discountValue: p.discountValue,
    brand: p.brand ? formatBrand(p.brand) : null,
    categories: p.categories.map(formatCategory),
    variants: p.variants.map(toVariantDto),
    images: p.images.map(toImageDto),
    relationships: p.relationships.map((r) => ({
      id: r.id,
      sourceProductId: r.sourceProductId,
      targetProductId: r.targetProductId,
      relationshipType: r.relationshipType as RelationshipResponse['relationshipType'],
      confirmedByAdmin: r.confirmedByAdmin,
      notes: r.notes,
      createdAt: r.createdAt.toISOString(),
    })),
    effectivePricing: p.effectivePricing,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}
