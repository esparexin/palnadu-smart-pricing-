import type { PricingDiscountType } from '@palnadu/contracts';
import { resolveEffectivePricing, type VariantPricingOverride } from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';

export function validateVariantPricingOrError(
  product: {
    mrpPaise: number;
    offerPricePaise: number;
    discountType: string;
    discountValue: number;
  },
  override: VariantPricingOverride,
  requestId: string,
) {
  try {
    resolveEffectivePricing(
      {
        mrpPaise: product.mrpPaise,
        offerPricePaise: product.offerPricePaise,
        discountType: product.discountType as PricingDiscountType,
        discountValue: product.discountValue,
      },
      override,
    );
    return null;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid pricing';
    return errorResponse('INVALID_PRICING', message, requestId);
  }
}
