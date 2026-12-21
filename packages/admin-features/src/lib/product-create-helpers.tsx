import { apiClient } from '@palnadu/api-client';
import { PRODUCT_IMAGE_LIMITS, type ResolvedProductFieldDto } from '@palnadu/contracts';
import type { productPricing } from '@palnadu/ui/pricing-fields';
import type { StagedImage } from '../components/catalogue/new-product-images-section';
import { cleanSpecificationsForSave, type ProductFormDraft } from './dynamic-specs';

export function appendStagedImages(prev: StagedImage[], files: File[]): StagedImage[] {
  const slots = PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT - prev.length;
  if (slots <= 0) return prev;
  return [
    ...prev,
    ...files.slice(0, slots).map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      altText: '',
      isPrimary: prev.length === 0 && idx === 0,
      status: 'pending' as const,
    })),
  ];
}

export function removeStagedImage(prev: StagedImage[], id: string): StagedImage[] {
  const target = prev.find((i) => i.id === id);
  if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
  const next = prev.filter((i) => i.id !== id);
  if (target?.isPrimary && next[0]) next[0].isPrimary = true;
  return next;
}

export function submitLabel(
  busy: boolean,
  progress: string | null,
  createdId: string | null,
): string {
  if (busy) return progress || 'Saving...';
  return createdId ? 'Retry Failed Uploads' : 'Create Product';
}

export async function createOrReuseDraft(
  createdProductId: string | null,
  draft: ProductFormDraft,
  resolvedFields: ResolvedProductFieldDto[],
  prices: ReturnType<typeof productPricing>,
): Promise<string> {
  if (createdProductId) return createdProductId;
  const created = await apiClient.catalogue.createProduct({
    name: draft.name.trim(),
    slug: draft.slug.trim(),
    templateId: draft.templateId,
    productRole: draft.productRole,
    model: draft.model.trim() || null,
    modelId: draft.modelId || null,
    mpn: draft.mpn.trim() || null,
    barcode: draft.barcode.trim() || null,
    gtin: draft.gtin.trim() || null,
    unit: draft.unit.trim() || 'piece',
    unitId: draft.unitId || null,
    compatibleModelIds: draft.compatibleModelIds,
    description: draft.description.trim() || null,
    brandId: draft.brandId.trim() || null,
    categoryIds: draft.selectedCategoryIds,
    status: 'draft',
    ...prices,
    specifications: cleanSpecificationsForSave(draft.specifications, resolvedFields),
    variants: draft.variants,
    images: [],
  });
  return created.id;
}

export function buildSimilarProductDraft(prev: ProductFormDraft): ProductFormDraft {
  return {
    ...prev,
    name: '',
    slug: '',
    isManualSlug: false,
    model: '',
    modelId: '',
    mpn: '',
    barcode: '',
    gtin: '',
    description: '',
    variants: [],
    pricing: {
      mrpRupees: '',
      offerPriceRupees: '',
      discountType: 'none',
      discountValueInput: '0',
    },
  };
}
