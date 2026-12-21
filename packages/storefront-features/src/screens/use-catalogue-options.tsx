'use client';

import { useEffect, useState } from 'react';
import type { BrandResponse } from '@palnadu/contracts';
import { useStorefront } from '../provider';
import { pageSize, type InitialCatalogue } from './catalogue-query';

export function useCatalogueOptions(initial: InitialCatalogue | undefined) {
  const storefront = useStorefront();
  const [categories, setCategories] = useState(initial?.categories);
  const [brands, setBrands] = useState<BrandResponse[]>([]);

  useEffect(() => {
    let active = true;
    void storefront
      .listBrands()
      .then((data) => active && setBrands(data))
      .catch(() => undefined);
    if (initial) {
      storefront.seedCatalogue(initial.categories, initial.data, {
        limit: pageSize,
        offset: 0,
        categorySlug: initial.categories.length === 1 ? initial.categories[0].slug : undefined,
      });
    } else {
      void storefront
        .listCategories()
        .catch(() => [])
        .then((data) => active && setCategories(data));
    }
    return () => {
      active = false;
    };
  }, [storefront, initial]);

  return { categories, brands };
}
