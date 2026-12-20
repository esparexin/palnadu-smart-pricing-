'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { PublicRecommendationItem } from '@palnadu/contracts';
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

  if (loading || recommendations.length === 0) {
    return null;
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <h2 className="text-base font-bold text-slate-900">Related Products</h2>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {recommendations.map((rec) => {
          const target = rec.product;
          const targetUrl = href(`/products/${target.slug}`);
          const image = target.images[0];
          return (
            <Link
              key={target.id}
              href={targetUrl}
              className="flex items-center gap-3 rounded-lg border border-slate-200 p-2.5 transition hover:border-blue-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-100 bg-slate-50">
                {image ? (
                  <CatalogueImage
                    sizes="48px"
                    src={image.url}
                    alt={image.altText || target.name}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <span className="text-xs font-bold text-slate-300">P</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-900">{target.name}</p>
                {rec.notes && (
                  <p className="line-clamp-1 break-words text-xs text-slate-500">{rec.notes}</p>
                )}
              </div>
              <span aria-hidden="true" className="shrink-0 text-ink-muted">
                →
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
