'use client';

import { useEffect, useState } from 'react';
import type { PublicProductDto } from '@palnadu/contracts';
import { useBasket } from './basket-context';
import { quoteItem } from './basket-helpers';

export function useQuoteItem(
  product: PublicProductDto,
  variant?: PublicProductDto['variants'][number],
) {
  const { items, addItem } = useBasket();
  const [added, setAdded] = useState(false);
  const line = quoteItem(product, variant);
  const inBasket = items.some(
    (item) => item.productId === line.productId && item.variantId === line.variantId,
  );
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
  return { added, inBasket, add };
}
