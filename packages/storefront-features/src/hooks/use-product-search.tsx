'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PublicProductDto } from '@palnadu/contracts';
import { useStorefront } from '../provider';

/**
 * Shared debounced product search hook with stale-response rejection and retry state,
 * reused by both desktop/tablet `CatalogueInlineSearch` and mobile `StorefrontSearchOverlay`.
 */
export function useProductSearch({
  active,
  query,
  limit,
}: {
  active: boolean;
  query: string;
  limit: number;
}) {
  const storefront = useStorefront();
  const seqRef = useRef(0);
  const [items, setItems] = useState<PublicProductDto[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const trimmed = query.trim();

  useEffect(() => {
    if (!active || !trimmed) {
      seqRef.current += 1;
      setItems([]);
      setTotal(0);
      setLoading(false);
      setError(null);
      return;
    }

    const seq = ++seqRef.current;
    setLoading(true);
    setError(null);
    const timer = window.setTimeout(() => {
      void storefront
        .listProducts({ q: trimmed, limit })
        .then((res) => {
          if (seqRef.current !== seq) return;
          setItems(res.items);
          setTotal(res.total);
          setLoading(false);
        })
        .catch((err) => {
          if (seqRef.current !== seq) return;
          setError(err instanceof Error ? err.message : 'Unable to search products.');
          setLoading(false);
        });
    }, 180);

    return () => window.clearTimeout(timer);
  }, [active, trimmed, limit, retryCount, storefront]);

  const retry = useCallback(() => setRetryCount((c) => c + 1), []);

  return { trimmed, items, total, loading, error, retry };
}
