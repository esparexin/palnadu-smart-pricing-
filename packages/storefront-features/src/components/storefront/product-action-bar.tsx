'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { PublicProductDto } from '@palnadu/contracts';
import { useNavigationDrafts } from '../../context/navigation';
import { useQuoteItem } from '../../context/use-quote-item';
import { useShop } from '../../context/shop-context';

export interface ProductActionBarProps {
  product: PublicProductDto;
}

/**
 * Compact inline variant selector, live cart-connected quantity control (`0 -> 1`,
 * `+`, `-`, `0` remove), and single primary Request Quote action.
 */
export function ProductActionBar({ product }: ProductActionBarProps) {
  const router = useRouter();
  const { href } = useShop();
  const drafts = useNavigationDrafts();
  const saved = drafts.product?.id === product.id ? drafts.product : undefined;

  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    product.variants.find((v) => v.id === saved?.variant)?.id ?? product.variants[0]?.id ?? '',
  );

  useEffect(() => {
    drafts.product = { id: product.id, variant: selectedVariantId, quantity: 1 };
  }, [drafts, product.id, selectedVariantId]);

  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId);
  const { inBasket, cartQuantity, add, setCartQuantity } = useQuoteItem(product, selectedVariant);

  const handleIncrease = () => {
    if (cartQuantity === 0) add(1);
    else setCartQuantity(cartQuantity + 1);
  };

  const handleDecrease = () => {
    if (cartQuantity <= 0) return;
    setCartQuantity(cartQuantity - 1);
  };

  const handleRequestQuote = () => {
    if (!inBasket) add(1);
    router.push(href('/basket'));
  };

  return (
    <section
      aria-label="Product options and quotation controls"
      className="space-y-3 border-t border-line pt-3"
    >
      {product.variants.length > 0 && (
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-ink">Option</span>
          {product.variants.length <= 8 ? (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Product options">
              {product.variants.map((v) => {
                const active = v.id === selectedVariantId;
                const label = v.model || v.sku || 'Standard';
                return (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedVariantId(v.id)}
                    className={`sq-press min-h-[44px] rounded-lg border px-3 py-1.5 text-left text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                      active
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line bg-surface-card text-ink hover:border-line-strong'
                    }`}
                  >
                    <span className="block">{label}</span>
                    {v.sku && v.sku !== label && (
                      <span className="block font-mono text-[10px] font-normal text-ink-muted">
                        {v.sku}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <select
              id="variant-select"
              aria-label="Option"
              value={selectedVariantId}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-line-strong bg-surface-card px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus"
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.model || v.sku || 'Option'} {v.sku ? `(${v.sku})` : ''}
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      <div className="flex items-center gap-2.5">
        <div
          role="group"
          aria-label={`Quantity (${product.unit})`}
          className="flex shrink-0 items-center rounded-lg border border-line-strong bg-surface-card"
        >
          <button
            type="button"
            disabled={cartQuantity <= 0}
            onClick={handleDecrease}
            aria-label="Decrease cart quantity"
            className="sq-press flex h-11 min-h-[44px] w-11 min-w-[44px] items-center justify-center rounded-l-lg text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
          >
            -
          </button>
          <span
            aria-live="polite"
            className="sq-tabular w-9 text-center text-sm font-semibold text-ink"
          >
            {cartQuantity}
          </span>
          <button
            type="button"
            onClick={handleIncrease}
            aria-label={cartQuantity === 0 ? 'Add 1 to quote cart' : 'Increase cart quantity'}
            className="sq-press flex h-11 min-h-[44px] w-11 min-w-[44px] items-center justify-center rounded-r-lg text-ink hover:bg-surface"
          >
            +
          </button>
        </div>

        <button
          type="button"
          onClick={handleRequestQuote}
          className="sq-press inline-flex h-11 min-h-[44px] min-w-0 flex-1 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
        >
          Request Quote
        </button>
      </div>
    </section>
  );
}
