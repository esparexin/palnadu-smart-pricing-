'use client';

import React from 'react';
import Link from 'next/link';
import type { BrandResponse, CategoryResponse } from '@palnadu/contracts';
import { BrandLogo } from '@palnadu/ui/brand-logo';
import { CatalogueImage } from './catalogue-image';

const MAX_DISCOVERY_CATEGORIES = 12;
const MAX_DISCOVERY_BRANDS = 12;

export function DiscoveryCategorySection({
  categories,
  href,
}: {
  categories: CategoryResponse[];
  href: (subPath: string) => string;
}) {
  if (categories.length === 0) return null;

  const byId = new Set(categories.map((c) => c.id));
  const roots = categories.filter((c) => !c.parentId || !byId.has(c.parentId));
  const childrenCount = new Map<string, number>();
  for (const c of categories) {
    if (c.parentId && byId.has(c.parentId)) {
      childrenCount.set(c.parentId, (childrenCount.get(c.parentId) ?? 0) + 1);
    }
  }
  const visible = (roots.length > 0 ? roots : categories).slice(0, MAX_DISCOVERY_CATEGORIES);

  return (
    <section aria-labelledby="discovery-categories-heading" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id="discovery-categories-heading" className="text-sm font-bold text-ink sm:text-base">
          Browse by Category
        </h2>
        {categories.length > 1 && (
          <Link
            href={href('/categories')}
            className="text-xs font-semibold text-accent hover:underline"
          >
            All categories &rarr;
          </Link>
        )}
      </div>

      <div className="flex gap-2.5 overflow-x-auto pb-1 sq-snap-x sq-no-scrollbar sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-4 xl:grid-cols-6">
        {visible.map((cat) => {
          const subCount = childrenCount.get(cat.id) ?? 0;
          return (
            <Link
              key={cat.id}
              href={href(`/?category=${encodeURIComponent(cat.slug)}`)}
              className="sq-press sq-snap-start flex min-w-[164px] shrink-0 items-center gap-3 rounded-xl border border-line bg-surface-card p-3 transition hover:border-accent hover:bg-accent-soft/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus sm:min-w-0"
            >
              {cat.imageUrl && (
                <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-line bg-white">
                  <CatalogueImage
                    sizes="44px"
                    src={cat.imageUrl}
                    alt={cat.name}
                    className="h-full w-full object-contain p-1"
                  />
                </div>
              )}
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-0.5">
                <span className="line-clamp-2 text-xs font-semibold text-ink sm:text-sm">
                  {cat.name}
                </span>
                {cat.description && (
                  <span className="line-clamp-1 text-[11px] text-ink-muted">{cat.description}</span>
                )}
                <span className="text-[11px] font-medium text-ink-muted">
                  {subCount > 0
                    ? `${subCount} ${subCount === 1 ? 'subcategory' : 'subcategories'}`
                    : 'View products'}{' '}
                  &rarr;
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function DiscoveryBrandSection({
  brands,
  href,
}: {
  brands: Pick<BrandResponse, 'id' | 'name' | 'slug'>[];
  href: (subPath: string) => string;
}) {
  if (brands.length === 0) return null;
  const visible = brands.slice(0, MAX_DISCOVERY_BRANDS);

  return (
    <section aria-labelledby="discovery-brands-heading" className="space-y-2.5">
      <h2 id="discovery-brands-heading" className="text-sm font-bold text-ink sm:text-base">
        Browse by Brand
      </h2>

      <div className="flex gap-2.5 overflow-x-auto pb-1 sq-snap-x sq-no-scrollbar sm:grid sm:grid-cols-4 sm:overflow-visible md:grid-cols-6">
        {visible.map((brand) => (
          <Link
            key={brand.id}
            href={href(`/?brand=${encodeURIComponent(brand.slug)}`)}
            aria-label={`Browse ${brand.name} products`}
            className="sq-press sq-snap-start flex min-h-[56px] min-w-[120px] shrink-0 items-center justify-center rounded-xl border border-line bg-surface-card px-3 py-2 transition hover:border-accent hover:bg-accent-soft/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus sm:min-w-0"
          >
            <BrandLogo
              slug={brand.slug}
              name={brand.name}
              className="h-6 w-auto max-w-[100px] object-contain"
              fallbackClassName="truncate text-xs font-semibold text-ink sm:text-sm"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
