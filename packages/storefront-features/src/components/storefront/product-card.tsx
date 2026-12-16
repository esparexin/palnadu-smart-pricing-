'use client';
import { CatalogueImage } from './catalogue-image';

import React from 'react';
import Link from 'next/link';
import type { PublicProductDto } from '@palnadu/contracts';
import { useQuoteItem } from '../../context/use-quote-item';
import { useShop } from '../../context/shop-context';
import { PricingDisclosure } from './pricing-disclosure';

// Product grid columns minus page gutters, gaps, borders and image padding.
const cardImageSizes = [
  '(min-width: 1280px) 266px',
  '(min-width: 1024px) calc(33.34vw - 58px)',
  '(min-width: 640px) calc(50vw - 58px)',
  'calc(100vw - 58px)',
].join(', ');

export interface ProductCardProps {
  product: PublicProductDto;
  priority?: boolean;
}

export const ProductCard = React.memo(function ProductCard({
  product,
  priority,
}: ProductCardProps) {
  const { added, inBasket: isInBasket, add } = useQuoteItem(product);
  const { href } = useShop();
  const productUrl = href(`/products/${product.slug}`);

  const primaryImage = product.images.find((img) => img.isPrimary) ?? product.images[0];
  const hasVariants = product.variants.length > 0;
  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md hover:border-slate-300 cursor-pointer focus-within:ring-2 focus-within:ring-blue-500">
      <div>
        {/* Product Image */}
        <div className="relative aspect-video w-full overflow-hidden bg-white flex items-center justify-center">
          {primaryImage ? (
            <CatalogueImage
              sizes={cardImageSizes}
              priority={priority}
              src={primaryImage.url}
              alt={primaryImage.altText || product.name}
              className="h-full w-full object-contain p-3"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400">
              <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="px-4 pb-4 pt-2">
          <p className="text-xs text-slate-600">
            {[
              product.brand?.name,
              ...product.categories.slice(0, 2).map((category) => category.name),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <h2 className="mt-2 text-base font-semibold text-slate-900 group-hover:text-blue-600 line-clamp-2 break-words">
            <Link
              href={productUrl}
              className="after:absolute after:inset-0 focus:outline-none focus:underline rounded"
            >
              {product.name}
            </Link>
          </h2>

          {product.model && !product.name.includes(product.model) && (
            <p className="mt-1 text-xs text-slate-500 font-mono break-all">
              Model: {product.model}
            </p>
          )}

          {product.description && (
            <p className="mt-2 text-sm text-slate-600 line-clamp-2 break-words">
              {product.description}
            </p>
          )}

          <PricingDisclosure variant="compact" className="mt-2.5" />
        </div>
      </div>

      {/* Action Footer */}
      <div className="relative border-t border-slate-100 p-4 pt-3">
        {hasVariants ? (
          <Link
            href={productUrl}
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Select Configuration ({product.variants.length} Options)
          </Link>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Link
              href={productUrl}
              className="flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
            >
              View Specs
            </Link>
            <button
              type="button"
              onClick={() => add()}
              aria-live="polite"
              className="flex min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 text-center"
            >
              {added ? '✓ Added' : isInBasket ? '+ Add More' : 'Add to Quote'}
            </button>
          </div>
        )}
      </div>
    </article>
  );
});
