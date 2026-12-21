'use client';
import React, { createContext, useContext, useState } from 'react';

import type { PublicProductSort } from '@palnadu/contracts';
import type { BasketItem } from './basket-helpers';
interface Drafts {
  catalogue?: {
    viewAll: boolean;
    sort?: PublicProductSort;
    search: string;
    category: string;
    brand: string;
    specs: string;
    page: number;
    scroll: number;
    url: string;
  };
  product?: { id: string; variant: string; quantity: number };
  basket?: {
    items: BasketItem[];
    termsAccepted: boolean;
    marketingOptIn: boolean;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    customerNotes: string;
  };
  profile?: { name?: string; email?: string; phone?: string };
}

const NavigationContext = createContext<Drafts | null>(null);

// Scoped to this mounted provider. Never serialize contact details into browser storage or URLs.
export function NavigationProvider({ children }: { children: React.ReactNode }) {
  const [drafts] = useState<Drafts>(() => ({}));
  return <NavigationContext.Provider value={drafts}>{children}</NavigationContext.Provider>;
}

export function useNavigationDrafts() {
  const drafts = useContext(NavigationContext);
  if (!drafts) throw new Error('NavigationProvider is required');
  return drafts;
}
