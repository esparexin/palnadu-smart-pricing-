'use client';

import React from 'react';
import Link from 'next/link';
import type { PublicProductDto } from '@palnadu/contracts';
import { ProductCard } from './product-card';

interface DiscoveryProductRailProps {
  headingId: string;
  title: string;
  viewAllHref: string;
  products: PublicProductDto[];
  priorityFirst?: boolean;
}

/**
 * Bounded responsive discovery product rail: smooth horizontal swipeable shelf on mobile/tablet
 * and crisp 4-column showcase grid on desktop (`lg:`).
 */
export function DiscoveryProductRail({
  headingId,
  title,
  viewAllHref,
  products,
  priorityFirst = false,
}: DiscoveryProductRailProps) {
  if (products.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-sm font-bold text-ink sm:text-base">
          {title}
        </h2>
        <Link href={viewAllHref} className="text-xs font-semibold text-accent hover:underline">
          Browse all &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-flow-col min-[360px]:auto-cols-[minmax(160px,46%)] min-[360px]:overflow-x-auto min-[360px]:pb-1 min-[360px]:sq-snap-x min-[360px]:sq-no-scrollbar sm:auto-cols-[minmax(200px,31%)] sm:gap-3 lg:grid-flow-row lg:grid-cols-4 lg:auto-cols-auto lg:overflow-visible lg:pb-0">
        {products.map((product, index) => (
          <div key={product.id} className="min-[360px]:sq-snap-start">
            <ProductCard product={product} priority={priorityFirst && index === 0} />
          </div>
        ))}
      </div>
    </section>
  );
}
