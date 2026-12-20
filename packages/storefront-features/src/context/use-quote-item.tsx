'use client';

import { useEffect, useState } from 'react';
import type { PublicProductDto } from '@palnadu/contracts';
import { useBasket } from './basket-context';
import { quoteItem } from './basket-helpers';

export function useQuoteItem(
  product: PublicProductDto,
  variant?: PublicProductDto['variants'][number],
) {
  const { items, addItem, updateQuantity } = useBasket();
  const [added, setAdded] = useState(false);
  const line = quoteItem(product, variant);
  const existing = items.find(
    (item) => item.productId === line.productId && item.variantId === line.variantId,
  );
  const cartQuantity = existing?.quantity ?? 0;
  const inBasket = cartQuantity > 0;
  useEffect(() => {
    setAdded(false);
  }, [line.variantId]);
  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1800);
    return () => clearTimeout(timer);
  }, [added]);
  function add(quantity = 1) {
    addItem(line, quantity);
    setAdded(true);
  }
  function setCartQuantity(quantity: number) {
    updateQuantity(line.productId, line.variantId, quantity);
  }
  return { added, inBasket, cartQuantity, add, setCartQuantity };
}
