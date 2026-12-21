'use client';

import React from 'react';
import Link from 'next/link';
import type { PublicProductDto } from '@palnadu/contracts';
import { useShop } from '../../context/shop-context';
import { CatalogueImage } from './catalogue-image';
import { UnlistedItemForm } from './unlisted-item-form';

interface CatalogueSearchSuggestionsProps {
  listboxId: string;
  query: string;
  loading: boolean;
  error: string | null;
  items: PublicProductDto[];
  total: number;
  activeIndex: number;
  onSelectProduct: () => void;
  onViewAll: () => void;
  onRetry: () => void;
}

/**
 * Anchored desktop/tablet search autocomplete panel sized cleanly to real backend results.
 * Renders compact suggestions, loading/error feedback, or a real unlisted product request action.
 */
export function CatalogueSearchSuggestions({
  listboxId,
  query,
  loading,
  error,
  items,
  total,
  activeIndex,
  onSelectProduct,
  onViewAll,
  onRetry,
}: CatalogueSearchSuggestionsProps) {
  const { href } = useShop();

  return (
    <div className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-[min(60dvh,400px)] overflow-y-auto overscroll-contain rounded-xl border border-line bg-surface-card shadow-lg">
      {loading && items.length === 0 && (
        <div role="status" className="px-3.5 py-3 text-xs font-medium text-ink-muted">
          Searching products...
        </div>
      )}

      {!loading && error && (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
          <span className="text-red-700">{error}</span>
          <button
            type="button"
            onClick={onRetry}
            className="font-semibold text-accent hover:underline"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-3">
          <span className="text-xs text-ink-muted">
            No matching products for &ldquo;{query}&rdquo;
          </span>
          <UnlistedItemForm variant="button" />
        </div>
      )}

      {items.length > 0 && (
        <>
          <ul
            id={listboxId}
            role="listbox"
            aria-label="Search suggestions"
            className="divide-y divide-line"
          >
            {items.map((item, idx) => {
              const primaryImage = item.images.find((i) => i.isPrimary) ?? item.images[0];
              const sub = [item.brand?.name, item.model, item.categories[0]?.name]
                .filter(Boolean)
                .join(' · ');
              const active = idx === activeIndex;
              return (
                <li
                  key={item.id}
                  id={`${listboxId}-opt-${idx}`}
                  role="option"
                  aria-selected={active}
                >
                  <Link
                    href={href(`/products/${item.slug}`)}
                    onClick={onSelectProduct}
                    className={`flex items-center gap-3 px-3 py-2 transition ${
                      active ? 'bg-accent-soft' : 'hover:bg-surface'
                    }`}
                  >
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-line bg-white">
                      {primaryImage ? (
                        <CatalogueImage
                          src={primaryImage.url}
                          alt=""
                          sizes="64px"
                          className="h-full w-full object-contain p-0.5"
                        />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-[10px] text-slate-300">
                          &mdash;
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-ink sm:text-sm">
                        {item.name}
                      </p>
                      {sub && <p className="truncate text-[11px] text-ink-muted">{sub}</p>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="border-t border-line bg-surface/60 px-3 py-2">
            <button
              type="button"
              onClick={onViewAll}
              className="flex min-h-[34px] w-full items-center justify-between text-xs font-semibold text-accent hover:underline"
            >
              <span>
                View all {total} matching {total === 1 ? 'product' : 'products'}
              </span>
              <span aria-hidden="true">&rarr;</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
