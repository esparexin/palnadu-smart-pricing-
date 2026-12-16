'use client';

import React, { useState, useEffect } from 'react';
import { useNavigationDrafts } from '../../context/navigation';
import { useRouter } from 'next/navigation';
import type { PublicProductDto } from '@palnadu/contracts';
import { useQuoteItem } from '../../context/use-quote-item';
import { useShop } from '../../context/shop-context';

export interface ProductActionBarProps {
  product: PublicProductDto;
}

function useConfiguration(product: PublicProductDto) {
  const drafts = useNavigationDrafts();
  const saved = drafts.product?.id === product.id ? drafts.product : undefined;
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product.variants.find((v) => v.id === saved?.variant)?.id ?? product.variants[0]?.id ?? '',
  );
  const [quantity, setQuantity] = useState(saved?.quantity ?? 1);

  useEffect(() => {
    drafts.product = { id: product.id, variant: selectedVariantId, quantity };
  }, [drafts, product.id, selectedVariantId, quantity]);
  return { selectedVariantId, setSelectedVariantId, quantity, setQuantity };
}

export function ProductActionBar({ product }: ProductActionBarProps) {
  const router = useRouter();
  const { href } = useShop();

  const { selectedVariantId, setSelectedVariantId, quantity, setQuantity } =
    useConfiguration(product);
  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId);
  const {
    added: justAdded,
    inBasket: isAlreadyInBasket,
    add,
  } = useQuoteItem(product, selectedVariant);
  const handleAddToBasket = () => add(quantity);
  const handleGetQuote = () => {
    if (!isAlreadyInBasket) handleAddToBasket();
    router.push(href('/basket'));
  };

  return (
    <>
      {/* In-flow configuration card - visible on all viewports for model & quantity selection */}
      <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        {product.variants.length > 0 && (
          <div>
            <label
              htmlFor="variant-select"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1"
            >
              Select Model / Option
            </label>
            <select
              id="variant-select"
              value={selectedVariantId}
              onChange={(e) => {
                setSelectedVariantId(e.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 min-h-[44px]"
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.model || v.sku || 'Variant'} {v.sku ? `(${v.sku})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 mr-2">
              Quantity ({product.unit}):
            </span>
            <div className="flex items-center rounded-lg border border-slate-300">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center text-slate-600 hover:bg-slate-100 rounded-l-lg transition focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                -
              </button>
              <span className="w-12 text-center text-sm font-semibold text-slate-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center text-slate-600 hover:bg-slate-100 rounded-r-lg transition focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 flex flex-wrap gap-2 border-t border-slate-200 bg-white p-3 pb-safe md:static md:px-0 md:pb-0">
          {selectedVariant && (
            <span className="w-full truncate text-sm font-medium md:hidden">
              {selectedVariant.model || selectedVariant.sku || 'Selected option'} · {quantity}{' '}
              {product.unit}
            </span>
          )}
          <button
            type="button"
            onClick={handleGetQuote}
            className="min-h-[44px] flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {isAlreadyInBasket ? 'View Basket' : 'Get Quote'}
          </button>
          <button
            type="button"
            onClick={handleAddToBasket}
            aria-live="polite"
            className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm font-semibold hover:bg-slate-50"
          >
            {justAdded ? 'Added' : isAlreadyInBasket ? 'Add more' : 'Add to basket'}
            {!justAdded && quantity > 1 ? ' (' + quantity + ')' : ''}
          </button>
        </div>
      </aside>
    </>
  );
}
