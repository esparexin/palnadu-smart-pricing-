'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  buildShopProductPath,
  type AdminProductDetailResponse,
  type ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../../context/auth-context';
import { copyPublicQuoteLink } from '../../lib/quote-links';
import { ProductOverviewCard } from '../catalogue/product-overview-card';
import { ProductVariantsSection } from '../catalogue/product-variants-section';
import { ProductImagesSection } from '../catalogue/product-images-section';
import { ProductRelationshipsSection } from '../catalogue/product-relationships-section';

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
  const { notify } = useNotification();
  const [product, setProduct] = useState<AdminProductDetailResponse | null>(null);
  const [resolvedFields, setResolvedFields] = useState<ResolvedProductFieldDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    if (!productId) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiClient.catalogue.getProduct(productId);
      setProduct(data);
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

  const quoteLinkPath = buildShopProductPath(activeShop?.slug, product.slug);

  return (
    <div className="space-y-6">
      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-slate-500 overflow-x-auto whitespace-nowrap">
            {!onClose && (
              <>
                <Link href="/admin/products" className="hover:text-slate-800 shrink-0">
                  Products
                </Link>
                <span aria-hidden="true">/</span>
              </>
            )}
            <span className="font-mono text-slate-700 break-all">{product.slug}</span>
          </div>
          <h1 className="mt-1 font-bold text-2xl text-slate-900 tracking-tight break-words">
            {product.name}
          </h1>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
          {onDuplicate ? (
            <button
              type="button"
              onClick={() => onDuplicate(product)}
              className="touch-target inline-flex items-center justify-center min-h-[44px] sm:min-h-[36px] w-full sm:w-auto rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-xs text-slate-700 hover:bg-slate-50 shrink-0"
            >
              Duplicate
            </button>
          ) : (
            <Link
              href={`/admin/products/new?duplicateFrom=${product.id}`}
              className="touch-target inline-flex items-center justify-center min-h-[44px] sm:min-h-[36px] w-full sm:w-auto rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-xs text-slate-700 hover:bg-slate-50 shrink-0"
            >
              Duplicate
            </Link>
          )}
          {product.status === 'published' && (
            <button
              type="button"
              onClick={() => void copyPublicQuoteLink(quoteLinkPath, notify, 'Get Quote link')}
              className="touch-target inline-flex items-center justify-center min-h-[44px] sm:min-h-[36px] w-full sm:w-auto rounded-md border border-emerald-600 bg-white px-3 py-1.5 font-medium text-xs text-emerald-700 hover:bg-emerald-50 shrink-0"
            >
              Copy Quote Link
            </button>
          )}
          {!onClose && (
            <Link
              href="/admin/products"
              className="touch-target inline-flex items-center justify-center min-h-[44px] sm:min-h-[36px] w-full sm:w-auto rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-xs text-slate-700 hover:bg-slate-50 shrink-0"
            >
              &larr; Back to Products
            </Link>
          )}
        </div>
      </div>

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
