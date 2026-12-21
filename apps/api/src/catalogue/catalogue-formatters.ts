import {
  AdminProductDetailResponseSchema,
  AdminProductListItemSchema,
  BrandResponseSchema,
  CategoryResponseSchema,
  ImageResponseSchema,
  nullToUndefined,
  omitUndefined,
  VariantResponseSchema,
  type AdminProductDetailResponse,
  type AdminProductListItem,
  type BrandResponse,
  type CategoryResponse,
  type ImageResponse,
  type VariantResponse,
} from '@palnadu/contracts';
import type {
  fetchProductDetail,
  findCategoryById,
  findProductById,
  findProductImageById,
  findVariantById,
} from '@palnadu/persistence';

export function formatCategory(
  c: NonNullable<Awaited<ReturnType<typeof findCategoryById>>>,
): CategoryResponse {
  return CategoryResponseSchema.parse(
    omitUndefined({
      id: c.id,
      name: c.name,
      slug: c.slug,
      parentId: c.parentId,
      description: c.description ?? null,
      imageUrl: c.imageUrl ?? null,
      displayOrder: c.displayOrder,
      status: c.status,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
    }),
  );
}

export function formatAdminCategory(
  c: NonNullable<Awaited<ReturnType<typeof findCategoryById>>>,
): CategoryResponse {
  return CategoryResponseSchema.parse(
    omitUndefined({
      ...formatCategory(c),
      scope: nullToUndefined(c.scope),
      visibility: nullToUndefined(c.visibility),
      canonicalId: c.canonicalId,
    }),
  );
}

export function formatBrand(b: {
  id: string;
  name: string;
  slug: string;
  aliases?: string[] | null;
  createdAt: Date;
  updatedAt: Date;
}): BrandResponse {
  return BrandResponseSchema.parse(
    omitUndefined({
      id: b.id,
      name: b.name,
      slug: b.slug,
      aliases: b.aliases && b.aliases.length > 0 ? b.aliases : undefined,
      createdAt: b.createdAt.toISOString(),
      updatedAt: b.updatedAt.toISOString(),
    }),
  );
}

export function formatAdminBrand(b: {
  id: string;
  name: string;
  slug: string;
  aliases?: string[] | null;
  scope: string;
  visibility: string;
  canonicalId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): BrandResponse {
  return BrandResponseSchema.parse(
    omitUndefined({
      ...formatBrand(b),
      scope: nullToUndefined(b.scope),
      visibility: nullToUndefined(b.visibility),
      canonicalId: b.canonicalId,
    }),
  );
}

export function toVariantDto(
  v: NonNullable<Awaited<ReturnType<typeof findVariantById>>>,
): VariantResponse {
  return VariantResponseSchema.parse(
    omitUndefined({
      id: v.id,
      productId: v.productId,
      sku: v.sku,
      model: v.model,
      mpn: nullToUndefined(v.mpn),
      barcode: nullToUndefined(v.barcode),
      gtin: nullToUndefined(v.gtin),
      options: v.options,
      mrpPaise: v.mrpPaise,
      offerPricePaise: v.offerPricePaise,
      discountType: v.discountType,
      discountValue: v.discountValue,
      createdAt: v.createdAt.toISOString(),
      updatedAt: v.updatedAt.toISOString(),
    }),
  );
}

export function toImageDto(
  img: NonNullable<Awaited<ReturnType<typeof findProductImageById>>>,
): ImageResponse {
  return ImageResponseSchema.parse({
    id: img.id,
    productId: img.productId,
    variantId: img.variantId ?? null,
    url: img.url,
    altText: img.altText,
    sortOrder: img.sortOrder,
    isPrimary: img.isPrimary,
    rightsStatus: img.rightsStatus,
    createdAt: img.createdAt.toISOString(),
  });
}

export function toProductListItemDto(
  p: NonNullable<Awaited<ReturnType<typeof findProductById>>>,
): AdminProductListItem {
  return AdminProductListItemSchema.parse(
    omitUndefined({
      id: p.id,
      brandId: p.brandId,
      templateId: p.templateId,
      name: p.name,
      slug: p.slug,
      productRole: p.productRole,
      model: p.model,
      mpn: nullToUndefined(p.mpn),
      barcode: nullToUndefined(p.barcode),
      gtin: nullToUndefined(p.gtin),
      unit: p.unit,
      specReviewRequired: p.specReviewRequired,
      status: p.status,
      mrpPaise: p.mrpPaise,
      offerPricePaise: p.offerPricePaise,
      discountType: p.discountType,
      discountValue: p.discountValue,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    }),
  );
}

export function toProductDetailDto(
  p: NonNullable<Awaited<ReturnType<typeof fetchProductDetail>>>,
): AdminProductDetailResponse {
  return AdminProductDetailResponseSchema.parse(
    omitUndefined({
      id: p.id,
      brandId: p.brandId,
      templateId: p.templateId,
      name: p.name,
      slug: p.slug,
      productRole: p.productRole,
      model: p.model,
      modelId: p.modelId,
      mpn: nullToUndefined(p.mpn),
      barcode: nullToUndefined(p.barcode),
      gtin: nullToUndefined(p.gtin),
      compatibleModelIds: p.compatibleModelIds,
      description: p.description,
      unit: p.unit,
      unitId: p.unitId,
      specifications: p.specifications,
      specReviewRequired: p.specReviewRequired,
      status: p.status,
      mrpPaise: p.mrpPaise,
      offerPricePaise: p.offerPricePaise,
      discountType: p.discountType,
      discountValue: p.discountValue,
      brand: p.brand ? formatBrand(p.brand) : null,
      categories: p.categories.map(formatCategory),
      variants: p.variants.map(toVariantDto),
      images: p.images.map(toImageDto),
      relationships: p.relationships.map((r) => ({
        id: r.id,
        sourceProductId: r.sourceProductId,
        targetProductId: r.targetProductId,
        relationshipType: r.relationshipType,
        confirmedByAdmin: r.confirmedByAdmin,
        notes: r.notes,
        createdAt: r.createdAt.toISOString(),
      })),
      effectivePricing: p.effectivePricing,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    }),
  );
}
