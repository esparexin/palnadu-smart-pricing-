'use client';

import React from 'react';
import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';
import type { ProductCoreFieldsProps } from './product-core-sections';
import { ProductIdentifiersFields } from './product-identifiers-fields';

export function getMissingPublishedImages(
  status: ProductCoreFieldsProps['status'],
  count?: number,
) {
  if (status !== 'published') return 0;
  return Math.max(0, PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED - (count ?? 0));
}

export function ProductCoreIdentifiersBlock({
  props,
  disabled,
}: {
  props: ProductCoreFieldsProps;
  disabled: boolean;
}) {
  if (
    !props.onProductRoleChange ||
    !props.onMpnChange ||
    !props.onBarcodeChange ||
    !props.onGtinChange
  ) {
    return null;
  }
  return (
    <ProductIdentifiersFields
      productRole={props.productRole ?? 'main_product'}
      onProductRoleChange={props.onProductRoleChange}
      mpn={props.mpn ?? ''}
      onMpnChange={props.onMpnChange}
      barcode={props.barcode ?? ''}
      onBarcodeChange={props.onBarcodeChange}
      gtin={props.gtin ?? ''}
      onGtinChange={props.onGtinChange}
      disabled={disabled}
    />
  );
}
