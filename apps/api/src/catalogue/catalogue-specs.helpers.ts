import {
  cleanSpecificationsForSave,
  validateSpecificationsAgainstFields,
  type AdminProductCreate,
  type AdminProductUpdate,
  type PricingDiscountType,
} from '@palnadu/contracts';
import {
  eq,
  findProductById,
  findProductByNormalizedSlug,
  productCategories,
  resolveProductForm,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import {
  missingProductReference,
  validateProductAndVariantsPricing,
  validateProductPatchPricing,
} from './catalogue.helpers.js';

export async function getProductCategoryIds(
  db: DatabaseClient['db'],
  productId: string,
): Promise<string[]> {
  const rows = await db
    .select({ categoryId: productCategories.categoryId })
    .from(productCategories)
    .where(eq(productCategories.productId, productId));
  return Array.isArray(rows) ? rows.map((r) => r.categoryId) : [];
}

export async function validateAndCleanProductSpecs(
  db: DatabaseClient['db'],
  shopId: string,
  params: {
    categoryIds: string[];
    templateId: string | null;
    specifications: Record<string, unknown>;
    status: string;
  },
  requestId: string,
) {
  const form = await resolveProductForm(db, shopId, {
    categoryIds: params.categoryIds,
    templateId: params.templateId,
  });
  const specError = validateSpecificationsAgainstFields(form.fields, params.specifications, {
    enforceRequired: params.status === 'published',
  });
  if (specError) {
    return {
      error: errorResponse('INVALID_SPECIFICATIONS', specError, requestId),
      cleaned: params.specifications,
    };
  }
  return {
    error: null,
    cleaned: cleanSpecificationsForSave(params.specifications, form.fields),
  };
}

export async function prepareProductCreate(
  db: DatabaseClient['db'],
  shopId: string,
  body: AdminProductCreate,
  requestId: string,
) {
  const missing = await missingProductReference(db, shopId, body, requestId);
  if (missing) return { status: 404 as const, error: missing };
  if (await findProductByNormalizedSlug(db, shopId, body.slug)) {
    return {
      status: 409 as const,
      error: errorResponse('DUPLICATE_PRODUCT', 'Product slug already exists', requestId),
    };
  }
  const specResult = await validateAndCleanProductSpecs(
    db,
    shopId,
    {
      categoryIds: body.categoryIds ?? [],
      templateId: body.templateId ?? null,
      specifications: body.specifications,
      status: body.status,
    },
    requestId,
  );
  if (specResult.error) return { status: 400 as const, error: specResult.error };

  const pricingError = validateProductAndVariantsPricing(
    {
      mrpPaise: body.mrpPaise,
      offerPricePaise: body.offerPricePaise,
      discountType: body.discountType,
      discountValue: body.discountValue,
    },
    body.variants,
  );
  if (pricingError) {
    return {
      status: 400 as const,
      error: errorResponse('INVALID_PRICING', pricingError, requestId),
    };
  }
  return { status: 200 as const, cleanedSpecs: specResult.cleaned };
}

function shouldValidatePatchSpecs(
  body: AdminProductUpdate,
  existing: NonNullable<Awaited<ReturnType<typeof findProductById>>>,
): boolean {
  const nextStatus = body.status ?? existing.status;
  return (
    body.specifications !== undefined ||
    body.categoryIds !== undefined ||
    body.templateId !== undefined ||
    nextStatus === 'published'
  );
}

export async function prepareProductPatch(
  db: DatabaseClient['db'],
  shopId: string,
  id: string,
  existing: NonNullable<Awaited<ReturnType<typeof findProductById>>>,
  body: AdminProductUpdate,
  requestId: string,
) {
  const missing = await missingProductReference(db, shopId, body, requestId);
  if (missing) return { status: 404 as const, error: missing };
  if (body.slug && (await findProductByNormalizedSlug(db, shopId, body.slug, id))) {
    return {
      status: 409 as const,
      error: errorResponse('DUPLICATE_PRODUCT', 'Product slug already exists', requestId),
    };
  }

  let cleanedSpecs = existing.specifications ?? {};
  if (shouldValidatePatchSpecs(body, existing)) {
    const effectiveCategoryIds =
      body.categoryIds !== undefined ? body.categoryIds : await getProductCategoryIds(db, id);
    const specResult = await validateAndCleanProductSpecs(
      db,
      shopId,
      {
        categoryIds: effectiveCategoryIds,
        templateId: body.templateId !== undefined ? body.templateId : existing.templateId,
        specifications: body.specifications ?? existing.specifications ?? {},
        status: body.status ?? existing.status,
      },
      requestId,
    );
    if (specResult.error) return { status: 400 as const, error: specResult.error };
    cleanedSpecs = specResult.cleaned;
  }

  const pricingError = await validateProductPatchPricing(db, shopId, id, existing, {
    mrpPaise: body.mrpPaise,
    offerPricePaise: body.offerPricePaise,
    discountType: body.discountType as PricingDiscountType | undefined,
    discountValue: body.discountValue,
  });
  if (pricingError) {
    return {
      status: 400 as const,
      error: errorResponse('INVALID_PRICING', pricingError, requestId),
    };
  }
  return { status: 200 as const, cleanedSpecs };
}
