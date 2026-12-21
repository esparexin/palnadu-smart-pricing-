'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { ProductRole, PublicProductDto } from '@palnadu/contracts';
import { DetailSkeleton } from '@palnadu/ui/skeleton';
import { ErrorState } from '@palnadu/ui/error-state';
import { useStorefront } from '../provider';
import { useShop } from '../context/shop-context';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { BrandLogo } from '@palnadu/ui/brand-logo';
import { ProductGallery } from '../components/storefront/product-gallery';
import { ProductSpecificationsTable } from '../components/storefront/product-specifications-table';
import { ProductRecommendationsList } from '../components/storefront/product-recommendations-list';
import { ProductActionBar } from '../components/storefront/product-action-bar';
import { PricingDisclosure } from '../components/storefront/pricing-disclosure';

const DESCRIPTION_PREVIEW_CHARS = 220;
const PRODUCT_ROLE_LABELS: Partial<Record<ProductRole, string>> = {
  accessory: 'Accessory',
  component: 'Component',
  spare_part: 'Spare Part',
  consumable: 'Consumable',
};

function ExpandableDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const long = text.length > DESCRIPTION_PREVIEW_CHARS;
  const visible =
    long && !expanded ? `${text.slice(0, DESCRIPTION_PREVIEW_CHARS).trimEnd()}…` : text;

  return (
    <div className="border-t border-line pt-2.5 text-sm leading-relaxed text-ink-muted">
      <p className="break-words">{visible}</p>
      {long && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-1 inline-flex min-h-[36px] items-center text-xs font-semibold text-accent hover:underline"
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      )}
    </div>
  );
}

function ProductDetailContent({
  product,
  href,
}: {
  product: PublicProductDto;
  href: (subPath: string) => string;
}) {
  return (
    <div className="space-y-4 sm:space-y-5">
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 overflow-x-auto whitespace-nowrap text-xs text-ink-muted md:flex"
      >
        <Link href={href('/')} className="hover:text-accent focus:outline-none focus:underline">
          Products
        </Link>
        <span aria-hidden="true">/</span>
        {product.categories[0] && (
          <>
            <Link
              href={href('/?category=' + encodeURIComponent(product.categories[0].slug))}
              className="hover:text-accent focus:outline-none focus:underline"
            >
              {product.categories[0].name}
            </Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span className="max-w-[200px] truncate font-medium text-ink sm:max-w-xs">
          {product.name}
        </span>
      </nav>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-10">
        <div className="lg:col-span-6">
          <ProductGallery images={product.images} productName={product.name} />
        </div>

        <div className="space-y-3.5 lg:col-span-6">
          {(product.brand || product.categories.length > 0) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
              {product.brand && <BrandLogo slug={product.brand.slug} name={product.brand.name} />}
              {product.categories.map((c) => (
                <Link
                  key={c.id}
                  className="inline-flex min-h-[32px] items-center font-medium text-accent hover:underline"
                  href={href('/?category=' + encodeURIComponent(c.slug))}
                >
                  {c.name}
                </Link>
              ))}
            </div>
          )}

          <div>
            {product.productRole && PRODUCT_ROLE_LABELS[product.productRole] && (
              <span className="mb-1 inline-flex items-center rounded-full border border-line bg-surface-card px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
                {PRODUCT_ROLE_LABELS[product.productRole]}
              </span>
            )}
            <h1 className="break-words text-lg font-bold tracking-tight text-ink sm:text-2xl">
              {product.name}
            </h1>
            <p className="mt-1 text-xs text-ink-muted">
              {[
                product.model && !product.name.includes(product.model)
                  ? `Model: ${product.model}`
                  : null,
                product.mpn ? `MPN: ${product.mpn}` : null,
                `Unit: ${product.unit}`,
                product.variants.length > 0 ? `${product.variants.length} options` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          {product.description && <ExpandableDescription text={product.description} />}

          <ProductSpecificationsTable product={product} sections="specs-only" compact />
          <ProductActionBar product={product} />
          <PricingDisclosure variant="primary" />
        </div>
      </div>

      <ProductSpecificationsTable product={product} sections="variants-only" />
      <ProductRecommendationsList productId={product.id} />
    </div>
  );
}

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
    <div className="storefront flex min-h-screen flex-col bg-surface">
      <StorefrontHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-3 py-3 sm:px-6 sm:py-5 lg:px-8"
      >
        {loading ? (
          <DetailSkeleton label="Loading product details..." />
        ) : error || !product ? (
          <ErrorState
            title="Product not found"
            message={error || 'The requested product could not be loaded.'}
            retry={fetchProduct}
            retryLabel="Try Again"
          />
        ) : (
          <ProductDetailContent product={product} href={href} />
        )}
      </main>

      <StorefrontFooter />
    </div>
  );
}
