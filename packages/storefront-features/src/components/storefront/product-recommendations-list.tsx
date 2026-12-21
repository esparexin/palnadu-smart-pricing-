'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ProductRelationshipType, PublicRecommendationItem } from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { useHorizontalScrollIndex } from '@palnadu/ui/use-horizontal-scroll-index';
import { useBasket } from '../../context/basket-context';
import { quoteItem } from '../../context/basket-helpers';
import { useShop } from '../../context/shop-context';
import { useStorefront } from '../../provider';
import { CatalogueImage } from './catalogue-image';

const RELATIONSHIP_LABELS: Record<ProductRelationshipType, string> = {
  required_dependency: 'Required Dependency',
  installation_requirement: 'Installation Requirement',
  optional_accessory: 'Optional Accessory',
  recommended_upgrade: 'Recommended Upgrade',
  compatible: 'Compatible',
  complementary: 'Complementary',
  related: 'Related',
};

export interface ProductRecommendationsListProps {
  productId: string;
}

export function ProductRecommendationsList({ productId }: ProductRecommendationsListProps) {
  const storefront = useStorefront();
  const { href } = useShop();
  const { items, addItem } = useBasket();
  const { notify } = useNotification();
  const [recommendations, setRecommendations] = useState<PublicRecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    storefront
      .getRecommendations(productId)
      .then((list) => {
        if (!active) return;
        setRecommendations(list);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setRecommendations([]);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [storefront, productId]);

  const { containerRef, activeIndex } = useHorizontalScrollIndex<HTMLDivElement>(
    recommendations.length,
  );

  if (loading || recommendations.length === 0) {
    return null;
  }

  return (
    <section aria-labelledby="related-products-heading" className="border-t border-line pt-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="related-products-heading" className="text-sm font-bold text-ink sm:text-base">
          Accessories &amp; Related Products
        </h2>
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
          const firstVariant = target.variants[0];
          const line = quoteItem(target, firstVariant);
          const inCart = items.find(
            (i) =>
              i.productId === line.productId && (i.variantId ?? null) === (line.variantId ?? null),
          );
          const badge = RELATIONSHIP_LABELS[rec.relationshipType];

          return (
            <div
              key={`${rec.relationshipType}-${target.id}`}
              className="sq-snap-start flex w-[80%] shrink-0 flex-col justify-between gap-2.5 rounded-xl border border-line bg-surface-card p-3 transition hover:border-accent sm:w-[48%] md:w-auto"
            >
              <Link
                href={targetUrl}
                className="flex items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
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
                <div className="min-w-0 flex-1 space-y-0.5">
                  <span className="inline-block rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                    {badge}
                  </span>
                  <p className="truncate text-sm font-semibold text-ink">{target.name}</p>
                  {rec.notes && (
                    <p className="line-clamp-1 break-words text-xs text-ink-muted">{rec.notes}</p>
                  )}
                </div>
              </Link>

              <button
                type="button"
                onClick={() => {
                  addItem(line, 1);
                  notify({ type: 'success', message: `${target.name} added to quote cart.` });
                }}
                className="sq-press touch-target inline-flex min-h-[44px] w-full items-center justify-center rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
              >
                {inCart ? `Add Another (${inCart.quantity} in quote)` : '+ Add to Quote'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
