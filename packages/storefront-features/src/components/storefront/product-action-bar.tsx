'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { PublicProductDto } from '@palnadu/contracts';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNavigationDrafts } from '../../context/navigation';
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
    cartQuantity,
    add,
    setCartQuantity,
  } = useQuoteItem(product, selectedVariant);

  const displayQty = isAlreadyInBasket ? cartQuantity : quantity;
  const handleDecrease = () =>
    isAlreadyInBasket ? setCartQuantity(cartQuantity - 1) : setQuantity((q) => Math.max(1, q - 1));
  const handleIncrease = () =>
    isAlreadyInBasket ? setCartQuantity(cartQuantity + 1) : setQuantity((q) => q + 1);
  const handleGetQuote = () => {
    if (!isAlreadyInBasket) add(quantity);
    router.push(href('/basket'));
  };

  const actionButtons = (
    <>
      <button
        type="button"
        onClick={handleGetQuote}
        className="min-h-[44px] flex-1 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-white hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
      >
        {isAlreadyInBasket ? `View Quote Cart (${cartQuantity})` : 'Get Quote'}
      </button>
      {!isAlreadyInBasket && (
        <button
          type="button"
          onClick={() => add(quantity)}
          aria-live="polite"
          className="min-h-[44px] flex-1 rounded-lg border border-line bg-surface-card px-3 py-2 text-sm font-semibold text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
        >
          {justAdded ? 'Added' : 'Add to Quote Cart'}
          {!justAdded && quantity > 1 ? ` (${quantity})` : ''}
        </button>
      )}
    </>
  );

  return (
    <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      {product.variants.length > 0 && (
        <div>
          <label
            htmlFor="variant-select"
            className="mb-1 block text-xs font-semibold text-slate-700"
          >
            Option
          </label>
          <select
            id="variant-select"
            value={selectedVariantId}
            onChange={(e) => setSelectedVariantId(e.target.value)}
            className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
          >
            {product.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.model || v.sku || 'Option'} {v.sku ? `(${v.sku})` : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-700">
          {isAlreadyInBasket ? `In Quote Cart (${product.unit})` : `Quantity (${product.unit})`}
        </span>
        <div className="flex items-center rounded-lg border border-slate-300 bg-white">
          <button
            type="button"
            onClick={handleDecrease}
            aria-label={isAlreadyInBasket ? 'Decrease cart quantity' : 'Decrease quantity'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-lg text-slate-700 hover:bg-slate-100"
          >
            -
          </button>
          <span className="w-10 text-center text-sm font-semibold text-slate-900">
            {displayQty}
          </span>
          <button
            type="button"
            onClick={handleIncrease}
            aria-label={isAlreadyInBasket ? 'Increase cart quantity' : 'Increase quantity'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-lg text-slate-700 hover:bg-slate-100"
          >
            +
          </button>
        </div>
      </div>

      <MobileActionBar ariaLabel="Product quote actions" className="gap-2 md:hidden">
        {actionButtons}
      </MobileActionBar>

      <div className="hidden items-center gap-2 md:flex">{actionButtons}</div>
    </aside>
  );
}
