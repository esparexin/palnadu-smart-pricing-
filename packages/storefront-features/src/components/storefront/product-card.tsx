'use client';

import React from 'react';
import Link from 'next/link';
import type { PublicProductDto } from '@palnadu/contracts';
import { useQuoteItem } from '../../context/use-quote-item';
import { useShop } from '../../context/shop-context';
import { CatalogueImage } from './catalogue-image';

const cardImageSizes = [
  '(min-width: 1280px) 224px',
  '(min-width: 1024px) calc(25vw - 44px)',
  '(min-width: 640px) calc(33.34vw - 40px)',
  '(min-width: 360px) calc(50vw - 24px)',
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
  const { added, inBasket: isInBasket, cartQuantity, add, setCartQuantity } = useQuoteItem(product);
  const { href } = useShop();
  const productUrl = href(`/products/${product.slug}`);

  const primaryImage = product.images.find((img) => img.isPrimary) ?? product.images[0];
  const hasVariants = product.variants.length > 0;
  const metaLine = [product.brand?.name, product.categories[0]?.name].filter(Boolean).join(' · ');

  return (
    <article className="sq-card group relative flex h-full flex-col justify-between overflow-hidden rounded-xl border border-line bg-surface-card transition-colors hover:border-line-strong focus-within:ring-2 focus-within:ring-accent-focus max-[359px]:flex-row">
      <div className="relative flex aspect-[4/3] w-full shrink-0 items-center justify-center overflow-hidden bg-slate-50/75 max-[359px]:aspect-auto max-[359px]:w-24">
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
            className="h-8 w-8 text-slate-300"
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

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 p-3">
        <div className="min-w-0 space-y-1">
          {metaLine && (
            <p className="truncate text-[11px] font-medium text-ink-muted">{metaLine}</p>
          )}
          <h2 className="min-h-[2.375rem] line-clamp-2 break-words text-[13px] font-semibold leading-snug text-ink group-hover:text-accent sm:text-sm">
            <Link
              href={productUrl}
              className="after:absolute after:inset-0 focus:outline-none focus:underline"
            >
              {product.name}
            </Link>
          </h2>
          {product.model && !product.name.includes(product.model) && (
            <p className="truncate font-mono text-[11px] text-ink-muted">{product.model}</p>
          )}
        </div>

        <div className="relative z-10 pt-0.5">
          {hasVariants ? (
            <Link
              href={productUrl}
              className="sq-press flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg border border-line-strong bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-accent hover:bg-accent-soft hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[40px]"
            >
              Options ({product.variants.length})
            </Link>
          ) : isInBasket ? (
            <div className="flex min-h-[44px] items-center justify-between rounded-lg border border-accent bg-accent-soft text-xs font-semibold text-accent lg:min-h-[40px]">
              <button
                type="button"
                onClick={() => setCartQuantity(cartQuantity - 1)}
                aria-label={`Decrease quantity for ${product.name}`}
                className="sq-press flex h-full min-h-[44px] min-w-[44px] items-center justify-center rounded-l-lg hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[40px] lg:min-w-[40px]"
              >
                -
              </button>
              <span className="sq-tabular px-1" aria-label={`${cartQuantity} in cart`}>
                {cartQuantity}
                <span className="hidden sm:inline"> in Cart</span>
              </span>
              <button
                type="button"
                onClick={() => setCartQuantity(cartQuantity + 1)}
                aria-label={`Increase quantity for ${product.name}`}
                className="sq-press flex h-full min-h-[44px] min-w-[44px] items-center justify-center rounded-r-lg hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[40px] lg:min-w-[40px]"
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => add()}
              aria-live="polite"
              className="sq-press flex min-h-[44px] w-full items-center justify-center whitespace-nowrap rounded-lg border border-accent/40 bg-accent-soft/80 px-2.5 py-1.5 text-xs font-semibold text-accent transition hover:border-accent hover:bg-accent hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[40px]"
            >
              {added ? 'Added' : 'Add to Quote'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
});
