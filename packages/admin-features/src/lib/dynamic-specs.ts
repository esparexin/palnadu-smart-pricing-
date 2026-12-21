import {
  applyFieldDefaultValues,
  cleanSpecificationsForSave as cleanSpecsContract,
  formatPaiseDecimal,
  hasSpecValue,
  isConditionalRuleSatisfied,
  isFieldVisiblySatisfied,
  paiseToRupeeInput,
  PRODUCT_IMAGE_LIMITS,
  slugify,
  toResolvedFieldFromCategoryAttribute,
  validateSpecificationsAgainstFields,
  type AdminProductDetailResponse,
  type CategoryAttributeDto,
  type PricingDiscountType,
  type ProductRole,
  type ProductStatus,
  type ProductVariantInput,
  type ResolvedProductFieldDto,
} from '@palnadu/contracts';

export {
  applyFieldDefaultValues,
  hasSpecValue,
  isConditionalRuleSatisfied,
  isFieldVisiblySatisfied,
  toResolvedFieldFromCategoryAttribute,
  validateSpecificationsAgainstFields,
};

export interface ProductPricingDraft {
  mrpRupees: string;
  offerPriceRupees: string;
  discountType: PricingDiscountType;
  discountValueInput: string;
}

export interface ProductFormDraft {
  name: string;
  slug: string;
  isManualSlug: boolean;
  productRole: ProductRole;
  model: string;
  modelId: string;
  mpn: string;
  barcode: string;
  gtin: string;
  unit: string;
  unitId: string;
  brandId: string;
  templateId: string | null;
  selectedCategoryIds: string[];
  compatibleModelIds: string[];
  description: string;
  specifications: Record<string, unknown>;
  variants: ProductVariantInput[];
  pricing: ProductPricingDraft;
}

export function buildDuplicateDraft(product: AdminProductDetailResponse): ProductFormDraft {
  const copyName = `${product.name} (Copy)`.slice(0, 255);
  return {
    name: copyName,
    slug: slugify(`${product.slug}-copy`).slice(0, 120),
    isManualSlug: false,
    productRole: product.productRole ?? 'main_product',
    model: product.model ?? '',
    modelId: product.modelId ?? '',
    mpn: '',
    barcode: '',
    gtin: '',
    unit: product.unit,
    unitId: product.unitId ?? '',
    brandId: product.brandId ?? '',
    templateId: product.templateId ?? null,
    selectedCategoryIds: product.categories.map((c) => c.id),
    compatibleModelIds: [...(product.compatibleModelIds ?? [])],
    description: product.description ?? '',
    specifications: { ...(product.specifications ?? {}) },
    variants: [],
    pricing: {
      mrpRupees: paiseToRupeeInput(product.mrpPaise, false),
      offerPriceRupees: paiseToRupeeInput(product.offerPricePaise, false),
      discountType: product.discountType,
      discountValueInput:
        product.discountType === 'percentage'
          ? (product.discountValue / 100).toString()
          : formatPaiseDecimal(product.discountValue),
    },
  };
}

const EMPTY_UNITS = new Map<string, string>();

function isResolvedField(
  item: ResolvedProductFieldDto | CategoryAttributeDto,
): item is ResolvedProductFieldDto {
  return 'slug' in item && !('attribute' in item);
}

export function normalizeToResolvedFields(
  fields: readonly (ResolvedProductFieldDto | CategoryAttributeDto)[],
): ResolvedProductFieldDto[] {
  return fields.map((item) =>
    isResolvedField(item) ? item : toResolvedFieldFromCategoryAttribute(item, EMPTY_UNITS, ''),
  );
}

export function validateDynamicRequiredSpecs(
  fields: readonly (ResolvedProductFieldDto | CategoryAttributeDto)[],
  specs: Record<string, unknown>,
  enforceRequired = true,
): string | null {
  return validateSpecificationsAgainstFields(normalizeToResolvedFields(fields), specs, {
    enforceRequired,
  });
}

export function cleanSpecificationsForSave(
  specs: Record<string, unknown>,
  fields: readonly (ResolvedProductFieldDto | CategoryAttributeDto)[],
): Record<string, unknown> {
  return cleanSpecsContract(specs, normalizeToResolvedFields(fields));
}

export function validateProductCore(params: {
  name: string;
  slug?: string;
  requireSlug?: boolean;
  status: ProductStatus;
  imageCount: number;
  mrpPaise: number;
  offerPricePaise: number;
  dynamicAttrs?: readonly (ResolvedProductFieldDto | CategoryAttributeDto)[];
  fields?: readonly ResolvedProductFieldDto[];
  specifications: Record<string, unknown>;
}): string | null {
  if (!params.name.trim()) return 'Product name is required.';
  if (params.requireSlug && !params.slug?.trim()) return 'URL slug is required.';
  const activeFields = params.fields ?? normalizeToResolvedFields(params.dynamicAttrs ?? []);
  const specError = validateSpecificationsAgainstFields(activeFields, params.specifications, {
    enforceRequired: params.status === 'published',
  });
  if (specError) return specError;
  if (params.mrpPaise > 0 && params.offerPricePaise > params.mrpPaise) {
    return 'Offer price cannot exceed MRP.';
  }
  if (params.status === 'published' && params.imageCount < PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED) {
    return `Published products require at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} images.`;
  }
  return null;
}
