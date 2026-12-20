'use client';

import React, { useEffect, useState } from 'react';
import type { AdminProductListItem } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

export function RelationshipTargetPicker({
  productId,
  linkedIds,
  selectedProduct,
  isSubmitting,
  resetKey,
  onSelectProduct,
}: {
  productId: string;
  linkedIds: ReadonlySet<string>;
  selectedProduct: AdminProductListItem | null;
  isSubmitting: boolean;
  resetKey: number;
  onSelectProduct: (item: AdminProductListItem | null) => void;
}) {
  const [productQuery, setProductQuery] = useState('');
  const [candidateProducts, setCandidateProducts] = useState<AdminProductListItem[]>([]);
  const [searchingProducts, setSearchingProducts] = useState(false);

  useEffect(() => {
    setProductQuery('');
  }, [resetKey]);

  useEffect(() => {
    let active = true;
    setSearchingProducts(true);
    const timer = setTimeout(() => {
      void apiClient.catalogue
        .listProducts({ q: productQuery.trim() || undefined, limit: 15, offset: 0 })
        .then((res) => {
          if (active) setCandidateProducts(res.items);
        })
        .catch(() => {
          if (active) setCandidateProducts([]);
        })
        .finally(() => {
          if (active) setSearchingProducts(false);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [productQuery]);

  const selectableProducts = candidateProducts.filter(
    (p) => p.id !== productId && !linkedIds.has(p.id),
  );

  return (
    <FormField id="rel-target-search" label="Target Product" required>
      {(controlProps) => (
        <div className="space-y-2">
          {selectedProduct ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs">
              <span className="truncate font-semibold text-emerald-950">
                {selectedProduct.name}
                {selectedProduct.model ? ` (${selectedProduct.model})` : ''}
              </span>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onSelectProduct(null)}
                className="shrink-0 font-semibold text-emerald-700 hover:text-emerald-900"
              >
                Change
              </button>
            </div>
          ) : (
            <>
              <input
                {...controlProps}
                disabled={isSubmitting}
                type="search"
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                placeholder="Search products by name or model..."
                className={fieldInputClass(false, 'emerald', 'bg-white')}
              />
              <div className="max-h-36 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200 bg-white">
                {searchingProducts ? (
                  <p className="px-3 py-2 text-xs text-slate-500">Searching products...</p>
                ) : selectableProducts.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-slate-500">
                    No matching unlinked products found.
                  </p>
                ) : (
                  selectableProducts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => onSelectProduct(item)}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-emerald-50"
                    >
                      <span className="truncate font-medium text-slate-900">{item.name}</span>
                      {item.model && (
                        <span className="shrink-0 font-mono text-[11px] text-slate-500">
                          {item.model}
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      )}
    </FormField>
  );
}
