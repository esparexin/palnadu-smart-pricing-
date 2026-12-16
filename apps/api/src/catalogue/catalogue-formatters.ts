import type { ImageResponse, VariantResponse } from '@palnadu/contracts';
import type { findCategoryById, findProductImageById, findVariantById } from '@palnadu/persistence';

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

export function formatAdminCategory(c: NonNullable<Awaited<ReturnType<typeof findCategoryById>>>) {
  return {
    ...formatCategory(c),
    scope: c.scope as 'global' | 'shop',
    visibility: c.visibility as 'private' | 'shared_pending' | 'approved_global',
    canonicalId: c.canonicalId,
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

export function formatAdminBrand(b: {
  id: string;
  name: string;
  slug: string;
  scope: string;
  visibility: string;
  canonicalId: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...formatBrand(b),
    scope: b.scope as 'global' | 'shop',
    visibility: b.visibility as 'private' | 'shared_pending' | 'approved_global',
    canonicalId: b.canonicalId,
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
