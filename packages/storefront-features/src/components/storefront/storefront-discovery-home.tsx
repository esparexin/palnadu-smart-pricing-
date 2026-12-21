'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { BrandResponse, CategoryResponse, PublicProductDto } from '@palnadu/contracts';
import { EmptyState } from '@palnadu/ui/empty-state';
import { useShop } from '../../context/shop-context';
import { useStorefront } from '../../provider';
import {
  DISCOVERY_MAX_CATEGORY_RAILS,
  DISCOVERY_NEWEST_LIMIT,
  DISCOVERY_RAIL_LIMIT,
} from '../../screens/catalogue-query';
import { CatalogueInlineSearch } from './catalogue-inline-search';
import { DiscoveryProductRail } from './discovery-product-rail';
import { DiscoveryBrandSection, DiscoveryCategorySection } from './discovery-sections';
import { UnlistedItemForm } from './unlisted-item-form';

interface CategoryCollectionRail {
  category: CategoryResponse;
  products: PublicProductDto[];
}

export function StorefrontDiscoveryHome({
  categories,
  brands,
  initialProducts,
  initialTotal,
}: {
  categories: CategoryResponse[];
  brands: Pick<BrandResponse, 'id' | 'name' | 'slug'>[];
  initialProducts: PublicProductDto[];
  initialTotal: number;
}) {
  const storefront = useStorefront();
  const { shop, displayName, href } = useShop();
  const [newest, setNewest] = useState<PublicProductDto[]>(
    initialProducts.slice(0, DISCOVERY_NEWEST_LIMIT),
  );
  const [total, setTotal] = useState(initialTotal);
  const [loaded, setLoaded] = useState(initialProducts.length > 0);
  const [categoryRails, setCategoryRails] = useState<CategoryCollectionRail[]>([]);

  useEffect(() => {
    let active = true;
    void storefront
      .listProducts({ limit: DISCOVERY_NEWEST_LIMIT, offset: 0, sort: 'newest' })
      .then((res) => {
        if (!active) return;
        setNewest(res.items);
        setTotal(res.total);
        setLoaded(true);
        if (res.total <= DISCOVERY_NEWEST_LIMIT || categories.length <= 1) return;

        const seenIds = new Set(res.items.map((p) => p.id));
        const byId = new Set(categories.map((c) => c.id));
        const roots = categories
          .filter((c) => !c.parentId || !byId.has(c.parentId))
          .slice(0, DISCOVERY_MAX_CATEGORY_RAILS);

        void Promise.all(
          roots.map((cat) =>
            storefront
              .listProducts({ categorySlug: cat.slug, limit: DISCOVERY_RAIL_LIMIT, sort: 'newest' })
              .then((catRes) => ({
                category: cat,
                products: catRes.items.filter((p) => !seenIds.has(p.id)),
              }))
              .catch(() => ({ category: cat, products: [] })),
          ),
        ).then((rails) => {
          if (active) setCategoryRails(rails.filter((r) => r.products.length > 0));
        });
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [storefront, categories]);

  return (
    <div className="space-y-6">
      <section className="space-y-3 border-b border-line pb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-ink sm:text-2xl">{displayName}</h1>
            {shop?.responseTimeframe && (
              <p className="text-xs font-medium text-ink-muted sm:text-sm">
                Official quotations replied within {shop.responseTimeframe}
              </p>
            )}
          </div>
          <Link
            href={href('/?view=all')}
            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-accent hover:underline sm:text-sm"
          >
            Browse All Products &rarr;
          </Link>
        </div>

        <div className="hidden md:block">
          <CatalogueInlineSearch className="max-w-xl" />
        </div>
      </section>

      <DiscoveryCategorySection categories={categories} href={href} />
      <DiscoveryBrandSection brands={brands} href={href} />

      {loaded && total === 0 ? (
        <EmptyState
          title="Catalogue coming soon"
          description="Request any product you need and our team will prepare a custom quotation."
        />
      ) : (
        <DiscoveryProductRail
          headingId="discovery-recent-heading"
          title="Recently Added Products"
          viewAllHref={href('/?view=all')}
          products={newest}
          priorityFirst
        />
      )}

      {categoryRails.map((rail) => (
        <DiscoveryProductRail
          key={rail.category.id}
          headingId={`discovery-cat-${rail.category.slug}`}
          title={rail.category.name}
          viewAllHref={href(`/?category=${encodeURIComponent(rail.category.slug)}`)}
          products={rail.products}
        />
      ))}

      <section className="space-y-3 border-t border-line pt-5">
        <UnlistedItemForm />
      </section>
    </div>
  );
}
