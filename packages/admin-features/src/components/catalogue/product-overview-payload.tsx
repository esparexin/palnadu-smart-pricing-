import type {
  AdminProductDetailResponse,
  AdminProductUpdate,
  PricingDiscountType,
  ProductRole,
  ProductStatus,
  ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { cleanSpecificationsForSave } from '../../lib/dynamic-specs';

export interface OverviewFieldsState {
  name: string;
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
  specifications: Record<string, unknown>;
  description: string;
  status: ProductStatus;
}

export function initialOverviewFields(product: AdminProductDetailResponse): OverviewFieldsState {
  return {
    name: product.name,
    productRole: product.productRole ?? 'main_product',
    model: product.model ?? '',
    modelId: product.modelId ?? '',
    mpn: product.mpn ?? '',
    barcode: product.barcode ?? '',
    gtin: product.gtin ?? '',
    unit: product.unit,
    unitId: product.unitId ?? '',
    brandId: product.brandId ?? '',
    templateId: product.templateId ?? null,
    selectedCategoryIds: product.categories.map((c) => c.id),
    compatibleModelIds: product.compatibleModelIds ?? [],
    specifications: product.specifications ?? {},
    description: product.description ?? '',
    status: product.status,
  };
}

export function buildOverviewUpdatePayload(
  fields: OverviewFieldsState,
  resolvedFields: ResolvedProductFieldDto[],
  prices: {
    mrpPaise: number;
    offerPricePaise: number;
    discountType: PricingDiscountType;
    discountValue: number;
  },
): AdminProductUpdate {
  return {
    name: fields.name.trim(),
    brandId: fields.brandId || null,
    templateId: fields.templateId,
    categoryIds: fields.selectedCategoryIds,
    productRole: fields.productRole,
    model: fields.model.trim() || null,
    modelId: fields.modelId || null,
    mpn: fields.mpn.trim() || null,
    barcode: fields.barcode.trim() || null,
    gtin: fields.gtin.trim() || null,
    unit: fields.unit.trim() || 'piece',
    unitId: fields.unitId || null,
    compatibleModelIds: fields.compatibleModelIds,
    specifications: cleanSpecificationsForSave(fields.specifications, resolvedFields),
    description: fields.description.trim() || null,
    status: fields.status,
    ...prices,
  };
}
