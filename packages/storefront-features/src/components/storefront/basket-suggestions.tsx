'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { PublicRecommendationItem } from '@palnadu/contracts';
import { useBasket, type BasketItem } from '../../context/basket-context';
import { quoteItem } from '../../context/basket-helpers';
import { useShop } from '../../context/shop-context';
import { useStorefront } from '../../provider';
import { CatalogueImage } from './catalogue-image';

/**
 * Surfaces real confirmed related products for items already in the quote cart,
 * providing an SSOT slot for future intelligent quotation suggestions.
 */
export function BasketSuggestions({ items }: { items: BasketItem[] }) {
  const storefront = useStorefront();
  const { addItem } = useBasket();
  const { href } = useShop();
  const [suggestions, setSuggestions] = useState<PublicRecommendationItem[]>([]);

  const seedProductId = items.find((item) => item.itemType !== 'unlisted')?.productId ?? null;
  const basketIdsKey = items.map((i) => i.productId).join(',');

  useEffect(() => {
    if (!seedProductId) {
      setSuggestions([]);
      return;
    }
    let active = true;
    const inBasketIds = new Set(basketIdsKey.split(',').filter(Boolean));
    storefront
      .getRecommendations(seedProductId)
      .then((res) => {
        if (!active) return;
        setSuggestions(res.filter((r) => !inBasketIds.has(r.product.id)).slice(0, 4));
      })
      .catch(() => {
        if (active) setSuggestions([]);
      });
    return () => {
      active = false;
    };
  }, [storefront, seedProductId, basketIdsKey]);

  if (suggestions.length === 0) return null;

  return (
    <section aria-label="Recommended additions" className="border-t border-line pt-3">
      <h2 className="text-xs font-semibold text-ink sm:text-sm">Recommended with your items</h2>
      <div className="sq-snap-x sq-no-scrollbar -mx-3 mt-2 flex gap-2.5 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
        {suggestions.map(({ product }) => {
          const img = product.images.find((i) => i.isPrimary) ?? product.images[0];
          const hasVariants = product.variants.length > 0;
          return (
            <div
              key={product.id}
              className="sq-snap-start flex w-56 shrink-0 items-center justify-between gap-2 rounded-lg border border-line bg-surface-card p-2"
            >
              <Link
                href={href(`/products/${product.slug}`)}
                className="flex min-w-0 flex-1 items-center gap-2 hover:text-accent"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded border border-line bg-white">
                  {img ? (
                    <CatalogueImage
                      sizes="40px"
                      src={img.url}
                      alt={img.altText || product.name}
                      className="h-full w-full object-contain p-0.5"
                    />
                  ) : (
                    <span className="text-[10px] font-bold text-ink-muted">P</span>
                  )}
                </div>
                <span className="line-clamp-2 min-w-0 text-xs font-medium text-ink">
                  {product.name}
                </span>
              </Link>
              {hasVariants ? (
                <Link
                  href={href(`/products/${product.slug}`)}
                  className="inline-flex min-h-[36px] shrink-0 items-center rounded-md border border-line px-2 text-xs font-semibold text-accent hover:bg-surface"
                >
                  Options
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => addItem(quoteItem(product), 1)}
                  aria-label={`Add ${product.name} to quote cart`}
                  className="sq-press inline-flex min-h-[36px] shrink-0 items-center rounded-md bg-accent px-2.5 text-xs font-semibold text-white hover:bg-accent-hover"
                >
                  + Add
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
