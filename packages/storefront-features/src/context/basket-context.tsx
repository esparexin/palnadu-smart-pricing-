'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  addItemToBasket,
  calculateBasketItemCount,
  getBasketStorageKey,
  removeBasketItem,
  updateBasketItemQuantity,
  type BasketItem,
} from './basket-helpers';

export type { BasketItem };

export interface BasketContextValue {
  items: BasketItem[];
  itemCount: number;
  isMounted: boolean;
  addItem: (item: Omit<BasketItem, 'quantity'>, quantity?: number) => void;
  updateQuantity: (
    productId: string,
    variantId: string | null | undefined,
    quantity: number,
  ) => void;
  removeItem: (productId: string, variantId?: string | null) => void;
  clearBasket: () => void;
}

const BasketContext = createContext<BasketContextValue | undefined>(undefined);

function readStoredBasket(storageKey: string): BasketItem[] {
  try {
    const stored = localStorage.getItem(storageKey);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore localStorage read errors
  }
  return [];
}

export function BasketProvider({
  children,
  shopSlug,
}: {
  children: React.ReactNode;
  shopSlug?: string | null;
}) {
  const storageKey = getBasketStorageKey(shopSlug);
  const [items, setItems] = useState<BasketItem[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const loadedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
    setItems(readStoredBasket(storageKey));
    loadedKeyRef.current = storageKey;
  }, [storageKey]);

  useEffect(() => {
    if (!isMounted || loadedKeyRef.current !== storageKey) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(items));
    } catch {
      // Ignore localStorage write errors
    }
  }, [items, isMounted, storageKey]);

  const addItem = (item: Omit<BasketItem, 'quantity'>, quantity = 1) => {
    setItems((prev) => addItemToBasket(prev, item, quantity));
  };

  const updateQuantity = (
    productId: string,
    variantId: string | null | undefined,
    quantity: number,
  ) => {
    setItems((prev) => updateBasketItemQuantity(prev, productId, variantId, quantity));
  };

  const removeItem = (productId: string, variantId?: string | null) => {
    setItems((prev) => removeBasketItem(prev, productId, variantId));
  };

  const clearBasket = () => {
    setItems([]);
  };

  const itemCount = calculateBasketItemCount(items);

  return (
    <BasketContext.Provider
      value={{
        items,
        itemCount,
        isMounted,
        addItem,
        updateQuantity,
        removeItem,
        clearBasket,
      }}
    >
      {children}
    </BasketContext.Provider>
  );
}

export function useBasket(): BasketContextValue {
  const context = useContext(BasketContext);
  if (!context) {
    throw new Error('useBasket must be used within a BasketProvider');
  }
  return context;
}
