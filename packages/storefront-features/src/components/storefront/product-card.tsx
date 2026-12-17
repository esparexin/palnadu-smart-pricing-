'use client';

import React from 'react';
import Link from 'next/link';
import type { PublicProductDto } from '@palnadu/contracts';
import { useQuoteItem } from '../../context/use-quote-item';
import { useShop } from '../../context/shop-context';
import { CatalogueImage } from './catalogue-image';

// Product grid columns minus page gutters, gaps, borders and image padding.
const cardImageSizes = [
  '(min-width: 1280px) 266px',
  '(min-width: 1024px) calc(33.34vw - 58px)',
  '(min-width: 640px) calc(50vw - 58px)',
  '96px',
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
  const metaLine = [product.brand?.name, product.categories[0]?.name].filter(Boolean).join(' · ');

  return (
    <article className="group relative flex flex-row items-stretch overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 hover:shadow-md focus-within:ring-2 focus-within:ring-blue-500 sm:flex-col sm:justify-between">
      {/* Media */}
      <div className="relative flex w-24 shrink-0 items-center justify-center bg-slate-50/70 sm:aspect-[4/3] sm:w-full">
        {primaryImage ? (
          <CatalogueImage
            sizes={cardImageSizes}
            priority={priority}
            src={primaryImage.url}
            alt={primaryImage.altText || product.name}
            className="h-full w-full object-contain p-2 sm:p-3"
          />
        ) : (
          <svg
            className="h-9 w-9 text-slate-300 sm:h-11 sm:w-11"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        )}
      </div>

      {/* Details & Action */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3 sm:p-3.5">
        <div className="min-w-0">
          {metaLine && <p className="truncate text-xs text-slate-500">{metaLine}</p>}
          <h2 className="mt-0.5 line-clamp-2 break-words text-sm font-semibold text-slate-900 group-hover:text-blue-600 sm:text-base">
            <Link
              href={productUrl}
              className="after:absolute after:inset-0 focus:outline-none focus:underline"
            >
              {product.name}
            </Link>
          </h2>
          {product.model && !product.name.includes(product.model) && (
            <p className="mt-0.5 truncate font-mono text-xs text-slate-500">{product.model}</p>
          )}
        </div>

        <div className="relative z-10 pt-1">
          {hasVariants ? (
            <Link
              href={productUrl}
              className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-blue-600 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Choose Option ({product.variants.length})
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => add()}
              aria-live="polite"
              className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {added ? 'Added to Quote' : isInBasket ? '+ Add Another' : 'Add to Quote'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
});
