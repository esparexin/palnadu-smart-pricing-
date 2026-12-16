'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { CategoryResponse } from '@palnadu/contracts';
import { useStorefront } from '../provider';
import { useShop } from '../context/shop-context';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { CategoryIcon } from '../components/storefront/category-icon';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { EmptyState } from '@palnadu/ui/empty-state';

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
        // If only one category exists, avoid redundant category selection and display its products directly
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

  // Group top-level categories and subcategories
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

      {/* Categories Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 space-y-6">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Product categories</h1>
        {loading ? (
          <LoadingState label="Loading product categories..." />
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
            description="No active categories with published products are currently available."
            action={{ label: 'Return to Catalogue', onClick: () => router.push(href('/')) }}
          />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rootCategories.map((cat) => {
              const children = subcategoriesMap.get(cat.id) ?? [];
              return (
                <li key={cat.id} className="rounded-xl border border-slate-200 bg-white">
                  <Link
                    href={href('/?category=' + encodeURIComponent(cat.slug))}
                    className="flex min-h-[60px] items-center gap-3 rounded-xl px-4 py-3 font-semibold hover:text-blue-700"
                  >
                    <CategoryIcon
                      name={cat.name}
                      slug={cat.slug}
                      className="h-5 w-5 shrink-0 text-slate-500"
                    />
                    <span className="flex-1 break-words">{cat.name}</span>
                    <span aria-hidden="true" className="text-slate-500">
                      →
                    </span>
                  </Link>
                  {children.length > 0 && (
                    <ul className="divide-y divide-slate-100 border-t border-slate-200">
                      {children.map((sub) => (
                        <li key={sub.id}>
                          <Link
                            className="flex min-h-[44px] items-center px-4 pl-12 text-sm text-blue-700 hover:underline"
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
