'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { CategoryResponse } from '@palnadu/contracts';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { EmptyState } from '@palnadu/ui/empty-state';
import { useStorefront } from '../provider';
import { useShop } from '../context/shop-context';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';

const SMALL_HIERARCHY_MAX_CATEGORIES = 12;

function CategoryHierarchyGroup({
  category,
  subcategories,
  defaultExpanded,
  href,
}: {
  category: CategoryResponse;
  subcategories: CategoryResponse[];
  defaultExpanded: boolean;
  href: (subPath: string) => string;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (subcategories.length === 0) {
    return (
      <li className="py-0.5 md:border-t md:border-line md:py-0 md:pt-2">
        <Link
          href={href('/?category=' + encodeURIComponent(category.slug))}
          className="flex min-h-[48px] items-center justify-between gap-3 px-3 text-sm font-semibold text-ink hover:text-accent md:px-0"
        >
          <span className="min-w-0 break-words">{category.name}</span>
          <span aria-hidden="true" className="shrink-0 text-ink-muted">
            &rarr;
          </span>
        </Link>
      </li>
    );
  }

  return (
    <li className="py-1 md:border-t md:border-line md:py-0 md:pt-2">
      <div className="flex items-center justify-between gap-2 px-3 md:px-0">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
          className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2 text-left text-sm font-semibold text-ink hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 ${
              expanded ? 'rotate-90' : ''
            }`}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
          <span className="min-w-0 break-words">{category.name}</span>
        </button>

        <Link
          href={href('/?category=' + encodeURIComponent(category.slug))}
          className="inline-flex min-h-[44px] shrink-0 items-center px-1 text-xs font-semibold text-accent hover:underline"
        >
          View all
        </Link>
      </div>

      {expanded && (
        <ul className="border-t border-line/70 md:mt-0.5 md:border-t-0">
          {subcategories.map((sub) => (
            <li key={sub.id}>
              <Link
                href={href('/?category=' + encodeURIComponent(sub.slug))}
                className="flex min-h-[44px] items-center justify-between gap-3 pl-9 pr-3 text-xs font-medium text-ink-muted hover:text-accent md:pl-6 md:pr-0 md:text-sm"
              >
                <span className="min-w-0 break-words">{sub.name}</span>
                <span aria-hidden="true" className="shrink-0 text-ink-muted">
                  &rarr;
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export default function CategoriesBrowsePage({ initial }: { initial?: CategoryResponse[] }) {
  const storefront = useStorefront();
  const { href } = useShop();
  const [categories, setCategories] = useState<CategoryResponse[]>(initial ?? []);
  const [loading, setLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const fetchCategories = () => {
    setLoading(true);
    setError(null);
    storefront
      .listCategories()
      .then((data) => {
        setCategories(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load categories');
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!initial) fetchCategories();
  }, [storefront, initial]);

  const byId = new Set(categories.map((c) => c.id));
  const rootCategories = categories.filter((c) => !c.parentId || !byId.has(c.parentId));
  const subcategoriesMap = new Map<string, CategoryResponse[]>();
  for (const c of categories) {
    if (c.parentId && byId.has(c.parentId)) {
      const list = subcategoriesMap.get(c.parentId) ?? [];
      list.push(c);
      subcategoriesMap.set(c.parentId, list);
    }
  }
  const smallHierarchy = categories.length <= SMALL_HIERARCHY_MAX_CATEGORIES;

  return (
    <div className="storefront flex min-h-screen flex-col bg-surface">
      <StorefrontHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 space-y-3 px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
      >
        <h1 className="text-lg font-bold tracking-tight text-ink sm:text-xl">Categories</h1>

        {loading ? (
          <LoadingState label="Loading categories..." />
        ) : error ? (
          <ErrorState
            title="Unable to load categories"
            message={error}
            retry={fetchCategories}
            retryLabel="Try Again"
          />
        ) : categories.length === 0 ? (
          <EmptyState
            title="No categories found"
            description="No product categories are available yet."
            action={{ label: 'Browse Products', onClick: () => router.push(href('/')) }}
          />
        ) : (
          <ul className="divide-y divide-line border-y border-line md:grid md:grid-cols-2 md:gap-6 md:divide-y-0 md:border-0 lg:grid-cols-3">
            {rootCategories.map((cat, idx) => (
              <CategoryHierarchyGroup
                key={cat.id}
                category={cat}
                subcategories={subcategoriesMap.get(cat.id) ?? []}
                defaultExpanded={smallHierarchy || idx === 0}
                href={href}
              />
            ))}
          </ul>
        )}
      </main>

      <StorefrontFooter />
    </div>
  );
}
