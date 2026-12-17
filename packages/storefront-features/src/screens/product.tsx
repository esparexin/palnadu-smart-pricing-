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

  return (
    <div className="storefront flex min-h-screen flex-col bg-slate-50">
      <StorefrontHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 pb-28 sm:px-6 md:pb-8 lg:px-8">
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
          <div className="space-y-5">
            {/* Breadcrumbs */}
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs text-slate-500"
            >
              <Link
                href={href('/')}
                className="hover:text-blue-600 focus:outline-none focus:underline"
              >
                Products
              </Link>
              <span aria-hidden="true">/</span>
              {product.categories[0] && (
                <>
                  <Link
                    href={href('/?category=' + encodeURIComponent(product.categories[0].slug))}
                    className="hover:text-blue-600 focus:outline-none focus:underline"
                  >
                    {product.categories[0].name}
                  </Link>
                  <span aria-hidden="true">/</span>
                </>
              )}
              <span className="max-w-[200px] truncate font-medium text-slate-800 sm:max-w-xs">
                {product.name}
              </span>
            </nav>

            {/* Overview Section */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-8">
              <ProductGallery images={product.images} productName={product.name} />

              <div className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  {(product.brand || product.categories.length > 0) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      {product.brand && (
                        <BrandLogo slug={product.brand.slug} name={product.brand.name} />
                      )}
                      {product.categories.map((c) => (
                        <Link
                          key={c.id}
                          className="inline-flex min-h-[32px] items-center font-medium text-blue-700 hover:underline"
                          href={href('/?category=' + encodeURIComponent(c.slug))}
                        >
                          {c.name}
                        </Link>
                      ))}
                    </div>
                  )}

                  <div>
                    <h1 className="break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                      {product.name}
                    </h1>
                    <p className="mt-1 text-xs text-slate-500">
                      {[
                        product.model && !product.name.includes(product.model)
                          ? `Model: ${product.model}`
                          : null,
                        `Unit: ${product.unit}`,
                        product.variants.length > 0 ? `${product.variants.length} options` : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>

                  {product.description && (
                    <p className="border-t border-slate-200 pt-3 text-sm leading-relaxed text-slate-700 break-words">
                      {product.description}
                    </p>
                  )}
                </div>

                <div className="space-y-3">
                  <ProductActionBar product={product} />
                  <PricingDisclosure variant="primary" />
                </div>
              </div>
            </div>

            <ProductSpecificationsTable product={product} />
            <ProductRecommendationsList productId={product.id} />
          </div>
        )}
      </main>

      <StorefrontFooter />
    </div>
  );
}
