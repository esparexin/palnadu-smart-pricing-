import type {
  CustomerEnquiryItem,
  QuotationItemPricingStatus,
  QuotationLineItemType,
} from '@palnadu/contracts';
import { resolveEffectivePricing } from './pricing.js';
import type { products, productVariants } from './schema.js';

export function generateReferenceNumber(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ENQ-${dateStr}-${rand}`;
}

export interface CalculatedQuotationLine {
  productName: string;
  productSlug: string;
  itemType: QuotationLineItemType;
  pricingStatus: QuotationItemPricingStatus;
  variantModel: string | null;
  requestedSpecs: string | null;
  sku: string | null;
  productId: string | null;
  variantId: string | null;
  quantity: number;
  unit: string;
  mrpPaise: number;
  offerPricePaise: number;
  discountType: 'none' | 'fixed' | 'percentage';
  discountValue: number;
  discountAmountPaise: number;
  finalUnitPricePaise: number;
  lineTotalPaise: number;
}

export function sumQuotedTotals(
  lines: Array<{
    pricingStatus: string;
    lineTotalPaise: number;
    discountAmountPaise: number;
    quantity: number;
  }>,
) {
  let subtotalPaise = 0;
  let discountTotalPaise = 0;
  for (const l of lines) {
    if (l.pricingStatus !== 'quoted') continue;
    subtotalPaise += l.lineTotalPaise;
    discountTotalPaise += l.discountAmountPaise * l.quantity;
  }
  return { subtotalPaise, discountTotalPaise, grandTotalPaise: subtotalPaise };
}

function buildUnlistedLine(
  item: Extract<CustomerEnquiryItem, { itemType: 'unlisted' }>,
): CalculatedQuotationLine {
  return {
    productName: item.productName.trim(),
    productSlug: 'unlisted',
    itemType: 'unlisted',
    pricingStatus: 'price_awaited',
    variantModel: item.variantModel?.trim() || null,
    requestedSpecs: item.requestedSpecs?.trim() || null,
    sku: null,
    productId: null,
    variantId: null,
    quantity: item.quantity,
    unit: item.unit?.trim() || 'piece',
    mrpPaise: 0,
    offerPricePaise: 0,
    discountType: 'none',
    discountValue: 0,
    discountAmountPaise: 0,
    finalUnitPricePaise: 0,
    lineTotalPaise: 0,
  };
}

function formatCataloguePricing(
  pricing: ReturnType<typeof resolveEffectivePricing>,
): Pick<
  CalculatedQuotationLine,
  | 'pricingStatus'
  | 'mrpPaise'
  | 'offerPricePaise'
  | 'discountType'
  | 'discountValue'
  | 'discountAmountPaise'
  | 'finalUnitPricePaise'
  | 'lineTotalPaise'
> {
  if (pricing.finalUnitPricePaise <= 0) {
    return {
      pricingStatus: 'price_awaited',
      mrpPaise: 0,
      offerPricePaise: 0,
      discountType: 'none',
      discountValue: 0,
      discountAmountPaise: 0,
      finalUnitPricePaise: 0,
      lineTotalPaise: 0,
    };
  }
  return {
    pricingStatus: 'quoted',
    mrpPaise: pricing.mrpPaise,
    offerPricePaise: pricing.offerPricePaise,
    discountType: pricing.discountType,
    discountValue: pricing.discountValue,
    discountAmountPaise: pricing.discountAmountPaise,
    finalUnitPricePaise: pricing.finalUnitPricePaise,
    lineTotalPaise: pricing.lineTotalPaise,
  };
}

function buildCatalogueLine(
  item: Extract<CustomerEnquiryItem, { productId: string }>,
  productMap: Map<string, typeof products.$inferSelect>,
  variantMap: Map<string, typeof productVariants.$inferSelect>,
): CalculatedQuotationLine {
  const product = productMap.get(item.productId);
  if (!product) {
    throw Object.assign(new Error(`Product ${item.productId} is not available for quotation`), {
      code: 'PRODUCT_NOT_FOUND',
    });
  }

  const variant = item.variantId ? variantMap.get(item.variantId) : null;
  if (item.variantId && (!variant || variant.productId !== item.productId)) {
    throw Object.assign(new Error(`Variant ${item.variantId} is not available for quotation`), {
      code: 'VARIANT_NOT_FOUND',
    });
  }

  const pricing = resolveEffectivePricing(
    {
      mrpPaise: product.mrpPaise,
      offerPricePaise: product.offerPricePaise,
      discountType: product.discountType as 'none' | 'fixed' | 'percentage',
      discountValue: product.discountValue,
    },
    variant
      ? {
          mrpPaise: variant.mrpPaise,
          offerPricePaise: variant.offerPricePaise,
          discountType: variant.discountType as 'none' | 'fixed' | 'percentage',
          discountValue: variant.discountValue,
        }
      : null,
    item.quantity,
  );

  return {
    productName: product.name,
    productSlug: product.slug,
    itemType: 'catalogue',
    variantModel: variant?.model ?? product.model ?? null,
    requestedSpecs: null,
    sku: variant?.sku ?? null,
    productId: item.productId,
    variantId: item.variantId ?? null,
    quantity: item.quantity,
    unit: product.unit,
    ...formatCataloguePricing(pricing),
  };
}

export function calculateQuotationLines(
  items: CustomerEnquiryItem[],
  productMap: Map<string, typeof products.$inferSelect>,
  variantMap: Map<string, typeof productVariants.$inferSelect>,
): CalculatedQuotationLine[] {
  return items.map((item) =>
    item.itemType === 'unlisted'
      ? buildUnlistedLine(item)
      : buildCatalogueLine(item, productMap, variantMap),
  );
}
