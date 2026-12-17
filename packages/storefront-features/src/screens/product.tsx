'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { PublicProductDto } from '@palnadu/contracts';
import { DetailSkeleton } from '@palnadu/ui/skeleton';
import { ErrorState } from '@palnadu/ui/error-state';
import { useStorefront } from '../provider';
import { useShop } from '../context/shop-context';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { BrandLogo } from '../components/storefront/brand-logo';
import { ProductGallery } from '../components/storefront/product-gallery';
import { ProductSpecificationsTable } from '../components/storefront/product-specifications-table';
import { ProductRecommendationsList } from '../components/storefront/product-recommendations-list';
import { ProductActionBar } from '../components/storefront/product-action-bar';
import { PricingDisclosure } from '../components/storefront/pricing-disclosure';

export default function ProductDetailPage({ initial }: { initial?: PublicProductDto }) {
  const storefront = useStorefront();
  const { href } = useShop();
  const params = useParams();
  const slug = params?.slug as string;

  const [product, setProduct] = useState<PublicProductDto | null>(initial ?? null);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  const fetchProduct = () => {
    if (!slug) return;
    setLoading(true);
    setError(null);

    storefront
      .getProductBySlug(slug)
      .then((data) => {
        setProduct(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Product not found');
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!initial) fetchProduct();
  }, [storefront, slug]);

  const hasBottomBar = Boolean(product && !loading && !error);

  return (
    <div
      className={`storefront flex min-h-screen flex-col bg-slate-50 ${hasBottomBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
    >
      <StorefrontHeader />

        {loading ? (
          <DetailSkeleton label="Loading product..." />
        ) : error || !product ? (
          <div className="py-8">
            <ErrorState
              title="Product unavailable"
              message={error || 'This product could not be found.'}
              retry={fetchProduct}
              retryLabel="Retry"
            />
            <div className="mt-4 text-center">
              <Link
                href={href('/')}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Browse Products
              </Link>
            </div>
          </div>
        ) : (
        )}
      </main>

      <StorefrontFooter />
    </div>
  );
}
