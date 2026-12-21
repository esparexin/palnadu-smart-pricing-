'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { PublicRecommendationItem } from '@palnadu/contracts';
import { useHorizontalScrollIndex } from '@palnadu/ui/use-horizontal-scroll-index';
import { useStorefront } from '../../provider';
import { useShop } from '../../context/shop-context';
import { CatalogueImage } from './catalogue-image';

export interface ProductRecommendationsListProps {
  productId: string;
}

export function ProductRecommendationsList({ productId }: ProductRecommendationsListProps) {
  const storefront = useStorefront();
  const { href } = useShop();
  const [recommendations, setRecommendations] = useState<PublicRecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    storefront
      .getRecommendations(productId)
      .then((items) => {
        setRecommendations(items);
        setLoading(false);
      })
      .catch(() => {
        setRecommendations([]);
        setLoading(false);
      });
  }, [storefront, productId]);

  const { containerRef, activeIndex } = useHorizontalScrollIndex<HTMLDivElement>(
    recommendations.length,
  );

  if (loading || recommendations.length === 0) {
    return null;
  }

  return (
    <section className="border-t border-line pt-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold text-ink sm:text-base">Related Products</h2>
        {recommendations.length > 1 && (
          <span
            aria-hidden="true"
            className="sq-tabular font-mono text-xs text-ink-muted md:hidden"
          >
            {String(activeIndex + 1).padStart(2, '0')}/
            {String(recommendations.length).padStart(2, '0')}
          </span>
        )}
      </div>

      <div
        ref={containerRef}
        className="sq-snap-x sq-no-scrollbar -mx-3 mt-2.5 flex gap-2.5 overflow-x-auto px-3 pb-1 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3"
      >
        {recommendations.map((rec) => {
          const target = rec.product;
          const targetUrl = href(`/products/${target.slug}`);
          const image = target.images[0];
          return (
            <Link
              key={target.id}
              href={targetUrl}
              className="sq-press sq-snap-start flex w-[76%] shrink-0 items-center gap-3 rounded-xl border border-line bg-surface-card p-2.5 transition hover:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus sm:w-[46%] md:w-auto"
            >
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white">
                {image ? (
                  <CatalogueImage
                    sizes="48px"
                    src={image.url}
                    alt={image.altText || target.name}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <span className="text-xs font-bold text-ink-muted">P</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{target.name}</p>
                {rec.notes && (
                  <p className="line-clamp-1 break-words text-xs text-ink-muted">{rec.notes}</p>
                )}
              </div>
              <span aria-hidden="true" className="shrink-0 text-ink-muted">
                &rarr;
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
