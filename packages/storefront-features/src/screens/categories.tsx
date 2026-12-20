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
import { CategoryIcon } from '../components/storefront/category-icon';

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
        // If only one category exists, open its products directly
        if (data.length === 1 && data[0]) {
          router.replace(href('/?category=' + encodeURIComponent(data[0].slug)));
        }
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load categories');
        setLoading(false);
      });
  };

  useEffect(() => {
    if (!initial) fetchCategories();
  }, [storefront]);

  const rootCategories = categories.filter((c) => !c.parentId);
  const subcategoriesMap = new Map<string, CategoryResponse[]>();
  for (const c of categories) {
    if (c.parentId) {
      const list = subcategoriesMap.get(c.parentId) ?? [];
      list.push(c);
      subcategoriesMap.set(c.parentId, list);
    }
  }

  return (
    <div className="storefront flex min-h-screen flex-col bg-slate-50">
      <StorefrontHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
      >
        <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">Categories</h1>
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
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
            {rootCategories.map((cat) => {
              const children = subcategoriesMap.get(cat.id) ?? [];
              return (
                <li
                  key={cat.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  <Link
                    href={href('/?category=' + encodeURIComponent(cat.slug))}
                    className="flex min-h-[52px] items-center gap-2 px-3 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 hover:text-blue-700 sm:gap-3 sm:px-4 sm:text-sm"
                  >
                    <CategoryIcon
                      name={cat.name}
                      slug={cat.slug}
                      className="h-5 w-5 shrink-0 text-slate-500"
                    />
                    <span className="min-w-0 flex-1 break-words">{cat.name}</span>
                    <span aria-hidden="true" className="shrink-0 text-ink-muted">
                      →
                    </span>
                  </Link>
                  {children.length > 0 && (
                    <ul className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/50">
                      {children.map((sub) => (
                        <li key={sub.id}>
                          <Link
                            className="flex min-h-[44px] items-center px-3 pl-9 text-xs text-blue-700 hover:underline sm:px-4 sm:pl-12 sm:text-sm"
                            href={href('/?category=' + encodeURIComponent(sub.slug))}
                          >
                            {sub.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <StorefrontFooter />
    </div>
  );
}
