'use client';

import React from 'react';
import {
  formatPaiseDecimal,
  paiseToRupeeInput,
  type AdminProductDetailResponse,
} from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import type { PricingState } from '@palnadu/ui/pricing-fields';

export function initialOverviewPricing(product: AdminProductDetailResponse): PricingState {
  const discountValueInput =
    product.discountType === 'percentage'
      ? (product.discountValue / 100).toString()
      : product.discountValue > 0
        ? formatPaiseDecimal(product.discountValue)
        : '0';
  return {
    mrpRupees: paiseToRupeeInput(product.mrpPaise),
    offerPriceRupees: paiseToRupeeInput(product.offerPricePaise),
    discountType: product.discountType,
    discountValueInput,
  };
}

export function ProductOverviewAlerts({
  mastersError,
  specReviewRequired,
  error,
  successMessage,
  onRetryMasters,
  onConfirmSpecReview,
  onClearError,
  onClearSuccess,
}: {
  mastersError: string | null;
  specReviewRequired?: boolean;
  error: string | null;
  successMessage: string | null;
  onRetryMasters: () => void;
  onConfirmSpecReview: () => void;
  onClearError: () => void;
  onClearSuccess: () => void;
}) {
  return (
    <>
      {mastersError && (
        <InlineAlert
          tone="error"
          message={`Unable to load brands/categories: ${mastersError}`}
          action={{ label: 'Retry', onClick: onRetryMasters }}
        />
      )}
      {specReviewRequired && (
        <InlineAlert
          tone="warning"
          message="Specification review requested: verify technical fields and confirm once accurate."
          action={{ label: 'Confirm Specs Reviewed', onClick: onConfirmSpecReview }}
        />
      )}
      {error && <InlineAlert tone="error" message={error} onDismiss={onClearError} />}
      {successMessage && (
        <InlineAlert tone="success" message={successMessage} onDismiss={onClearSuccess} />
      )}
    </>
  );
}
