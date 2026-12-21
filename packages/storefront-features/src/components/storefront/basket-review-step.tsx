'use client';

import React from 'react';
import type { BasketItem } from '../../context/basket-context';
import { BasketItemRow } from './basket-item-row';
import { BasketSuggestions } from './basket-suggestions';
import { PricingDisclosure } from './pricing-disclosure';
import { UnlistedItemForm } from './unlisted-item-form';

export interface BasketReviewStepProps {
  items: BasketItem[];
  itemCount: number;
  onUpdateQuantity: (productId: string, variantId: string | null | undefined, qty: number) => void;
  onRemoveItem: (productId: string, variantId?: string | null) => void;
  onClearBasket: () => void;
  onContinue: () => void;
}

/** Step 1 of Quote Cart: review quantities, request custom items, and continue to contact confirmation. */
export function BasketReviewStep({
  items,
  itemCount,
  onUpdateQuantity,
  onRemoveItem,
  onClearBasket,
  onContinue,
}: BasketReviewStepProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div>
          <h1 className="text-base font-bold tracking-tight text-ink sm:text-lg">
            Quote Cart ({itemCount} {itemCount === 1 ? 'item' : 'items'})
          </h1>
          <p className="text-[11px] text-ink-muted">Step 1 of 2 · Review items</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClearBasket}
            className="inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-red-600 hover:text-red-700"
          >
            Clear all
          </button>
          {items.length >= 4 && (
            <button
              type="button"
              onClick={onContinue}
              className="sq-press inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover sm:text-sm"
            >
              Continue &rarr;
            </button>
          )}
        </div>
      </div>

      <div className="divide-y divide-line border-b border-line">
        {items.map((item) => (
          <BasketItemRow
            key={`${item.productId}-${item.variantId ?? 'base'}`}
            item={item}
            onUpdateQuantity={(qty) => onUpdateQuantity(item.productId, item.variantId, qty)}
            onRemove={() => onRemoveItem(item.productId, item.variantId)}
          />
        ))}
      </div>

      <UnlistedItemForm />
      <BasketSuggestions items={items} />
      <PricingDisclosure variant="basket" />

      <div className="pt-1">
        <button
          type="button"
          onClick={onContinue}
          className="sq-press inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
        >
          Continue
        </button>
      </div>
    </div>
  );
}
