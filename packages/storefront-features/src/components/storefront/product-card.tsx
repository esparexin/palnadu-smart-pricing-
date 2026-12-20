'use client';

import React from 'react';
import Link from 'next/link';
import type { PublicProductDto } from '@palnadu/contracts';
import { useQuoteItem } from '../../context/use-quote-item';
import { useShop } from '../../context/shop-context';
import { CatalogueImage } from './catalogue-image';

// Product grid columns minus page gutters, gaps, borders and image padding.
const cardImageSizes = [
  '(min-width: 1280px) 224px',
  '(min-width: 1024px) calc(25vw - 44px)',
  '(min-width: 640px) calc(33.34vw - 40px)',
  'calc(50vw - 24px)',
].join(', ');

export interface ProductCardProps {
  product: PublicProductDto;
  priority?: boolean;
}

export const ProductCard = React.memo(function ProductCard({
  product,
  priority,
}: ProductCardProps) {
  const { added, inBasket: isInBasket, cartQuantity, add, setCartQuantity } = useQuoteItem(product);
  const { href } = useShop();
  const productUrl = href(`/products/${product.slug}`);

  const primaryImage = product.images.find((img) => img.isPrimary) ?? product.images[0];
  const hasVariants = product.variants.length > 0;
  const metaLine = [product.brand?.name, product.categories[0]?.name].filter(Boolean).join(' · ');

  return (
    <article className="sq-card group relative flex flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface-card hover:border-slate-300 focus-within:ring-2 focus-within:ring-accent-focus">
      <div className="relative flex h-32 w-full items-center justify-center overflow-hidden border-b border-slate-100 bg-white sm:h-36">
        {primaryImage ? (
          <CatalogueImage
            sizes={cardImageSizes}
            priority={priority}
            src={primaryImage.url}
            alt={primaryImage.altText || product.name}
            className="h-full w-full object-contain p-2.5 transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <svg
            className="h-9 w-9 text-slate-300"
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

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-2.5">
        <div className="min-w-0">
          {metaLine && <p className="truncate text-[11px] text-slate-500">{metaLine}</p>}
          <h2 className="mt-0.5 line-clamp-2 break-words text-xs font-semibold leading-snug text-ink group-hover:text-accent sm:text-sm">
            <Link
              href={productUrl}
              className="after:absolute after:inset-0 focus:outline-none focus:underline"
            >
              {product.name}
            </Link>
          </h2>
          {product.model && !product.name.includes(product.model) && (
            <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">{product.model}</p>
          )}
        </div>

        <div className="relative z-10 pt-0.5">
          {hasVariants ? (
            <Link
              href={productUrl}
              className="flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg border border-accent bg-surface-card px-2 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[38px]"
            >
              Options ({product.variants.length})
            </Link>
          ) : isInBasket ? (
            <div className="flex min-h-[44px] items-center justify-between rounded-lg border border-accent bg-accent-soft text-xs font-semibold text-accent lg:min-h-[38px]">
              <button
                type="button"
                onClick={() => setCartQuantity(cartQuantity - 1)}
                aria-label={`Decrease quantity for ${product.name}`}
                className="flex h-full min-h-[44px] min-w-[44px] items-center justify-center rounded-l-lg hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[38px] lg:min-w-[38px]"
              >
                -
              </button>
              <span className="truncate px-1">{cartQuantity} in Cart</span>
              <button
                type="button"
                onClick={() => setCartQuantity(cartQuantity + 1)}
                aria-label={`Increase quantity for ${product.name}`}
                className="flex h-full min-h-[44px] min-w-[44px] items-center justify-center rounded-r-lg hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[38px] lg:min-w-[38px]"
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => add()}
              aria-live="polite"
              className="flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[38px]"
            >
              {added ? 'Added' : 'Add to Quote'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
});
