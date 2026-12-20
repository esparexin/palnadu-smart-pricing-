'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { AdminProductDetailResponse, ResolvedProductFieldDto } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ErrorState } from '@palnadu/ui/error-state';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { LoadingState } from '@palnadu/ui/loading-state';
import { useAuth } from '../../context/auth-context';
import { ProductImagesSection } from '../catalogue/product-images-section';
import { ProductOverviewCard } from '../catalogue/product-overview-card';
import { ProductRelationshipsSection } from '../catalogue/product-relationships-section';
import { ProductVariantsSection } from '../catalogue/product-variants-section';
import { ProductDetailHeader } from './product-detail-header';

export default function ProductDetailWorkflow({
  productId,
  onClose,
  onSaved,
  onDuplicate,
}: {
  productId: string;
  onClose?: () => void;
  onSaved?: () => void;
  onDuplicate?: (product: AdminProductDetailResponse) => void;
}) {
  const { activeShop } = useAuth();
  const [product, setProduct] = useState<AdminProductDetailResponse | null>(null);
  const [resolvedFields, setResolvedFields] = useState<ResolvedProductFieldDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    if (!productId) return;
    setIsLoading(true);
    setError(null);
    try {
      setProduct(await apiClient.catalogue.getProduct(productId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load product');
    } finally {
      setIsLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const refreshAfterSave = () => {
    onSaved?.();
    void loadProduct();
  };

  if (isLoading && !product) {
    return <LoadingState label="Loading product details..." />;
  }

  if (!product) {
    return (
      <ErrorState
        title="Product Not Found"
        message={error ?? 'The requested product could not be located.'}
        retry={loadProduct}
      />
    );
  }

  return (
    <div className="space-y-6">
      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}
      <ProductDetailHeader
        product={product}
        shopSlug={activeShop?.slug}
        onClose={onClose}
        onDuplicate={onDuplicate}
      />

      <ProductOverviewCard
        product={product}
        onRefresh={refreshAfterSave}
        onFieldsChange={setResolvedFields}
      />

      {product.variants.length > 0 && (
        <ProductVariantsSection
          productId={product.id}
          variants={product.variants}
          variantOptionFields={resolvedFields.filter((f) => f.isVariantOption)}
          onRefresh={refreshAfterSave}
        />
      )}

      <ProductImagesSection
        productId={product.id}
        images={product.images}
        onRefresh={refreshAfterSave}
        productStatus={product.status}
      />

      <ProductRelationshipsSection
        productId={product.id}
        relationships={product.relationships}
        onRefresh={refreshAfterSave}
      />
    </div>
  );
}
