import {
  PRODUCT_IMAGE_LIMITS,
  slugify,
  type AdminProductDetailResponse,
  type CategoryAttributeDto,
  type MasterConditionalRule,
  type PricingDiscountType,
  type ProductStatus,
} from '@palnadu/contracts';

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
  model: string;
  modelId: string;
  unit: string;
  unitId: string;
  brandId: string;
  selectedCategoryIds: string[];
  compatibleModelIds: string[];
  description: string;
  specifications: Record<string, unknown>;
  pricing: ProductPricingDraft;
}

export function buildDuplicateDraft(product: AdminProductDetailResponse): ProductFormDraft {
  const copyName = `${product.name} (Copy)`.slice(0, 255);
  return {
    name: copyName,
    slug: slugify(`${product.slug}-copy`).slice(0, 120),
    isManualSlug: false,
    model: product.model ?? '',
    modelId: product.modelId ?? '',
    unit: product.unit,
    unitId: product.unitId ?? '',
    brandId: product.brandId ?? '',
    selectedCategoryIds: product.categories.map((c) => c.id),
    compatibleModelIds: [...(product.compatibleModelIds ?? [])],
    description: product.description ?? '',
    specifications: { ...(product.specifications ?? {}) },
    pricing: {
      mrpRupees: (product.mrpPaise / 100).toFixed(2),
      offerPriceRupees: (product.offerPricePaise / 100).toFixed(2),
      discountType: product.discountType,
      discountValueInput:
        product.discountType === 'percentage'
          ? (product.discountValue / 100).toString()
          : (product.discountValue / 100).toFixed(2),
    },
  };
}

export function mergeCategoryAttributes(lists: CategoryAttributeDto[][]): CategoryAttributeDto[] {
  const map = new Map<string, CategoryAttributeDto>();
  for (const list of lists) {
    for (const item of list) {
      const existing = map.get(item.attributeId);
      if (!existing) {
        map.set(item.attributeId, { ...item });
      } else {
        existing.isRequired = existing.isRequired || item.isRequired;
        existing.sortOrder = Math.min(existing.sortOrder, item.sortOrder);
      }
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.attribute.name.localeCompare(b.attribute.name),
  );
}

export function isConditionalRuleSatisfied(
  rule: MasterConditionalRule | null | undefined,
  specs: Record<string, unknown>,
): boolean {
  if (!rule) return true;
  const raw = specs[rule.dependsOnAttributeSlug];
  if (raw === undefined || raw === null || raw === '') return false;
  const values = Array.isArray(raw) ? raw.map(String) : [String(raw)];
  const expected = Array.isArray(rule.value) ? rule.value.map(String) : [String(rule.value)];

  if (rule.operator === 'eq') return values.includes(expected[0] ?? '');
  if (rule.operator === 'neq') return !values.includes(expected[0] ?? '');
  return values.some((v) => expected.includes(v));
}

export function hasSpecValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

export function validateDynamicRequiredSpecs(
  attrs: CategoryAttributeDto[],
  specs: Record<string, unknown>,
): string | null {
  for (const entry of attrs) {
    if (!isConditionalRuleSatisfied(entry.attribute.conditionalRule, specs)) continue;
    if (entry.isRequired && !hasSpecValue(specs[entry.attribute.slug])) {
      return `"${entry.attribute.name}" is required for the selected category.`;
    }
  }
  return null;
}

export function cleanSpecificationsForSave(
  specs: Record<string, unknown>,
  visibleAttrs: CategoryAttributeDto[],
): Record<string, unknown> {
  const hiddenSlugs = new Set(
    visibleAttrs
      .filter((a) => !isConditionalRuleSatisfied(a.attribute.conditionalRule, specs))
      .map((a) => a.attribute.slug),
  );
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(specs)) {
    const key = k.trim();
    if (!key || hiddenSlugs.has(key) || !hasSpecValue(v)) continue;
    out[key] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}

export function validateProductCore(params: {
  name: string;
  slug?: string;
  requireSlug?: boolean;
  status: ProductStatus;
  imageCount: number;
  mrpPaise: number;
  offerPricePaise: number;
  dynamicAttrs: CategoryAttributeDto[];
  specifications: Record<string, unknown>;
}): string | null {
  if (!params.name.trim()) return 'Product name is required.';
  if (params.requireSlug && !params.slug?.trim()) return 'URL slug is required.';
  const specError = validateDynamicRequiredSpecs(params.dynamicAttrs, params.specifications);
  if (specError) return specError;
  if (params.mrpPaise > 0 && params.offerPricePaise > params.mrpPaise) {
    return 'Offer price cannot exceed MRP.';
  }
  if (params.status === 'published' && params.imageCount < PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED) {
    return `Published products require at least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} images.`;
  }
  return null;
}
