'use client';

import { useCallback, useEffect, useState } from 'react';
import type {
  BrandResponse,
  CategoryResponse,
  MasterModelDto,
  MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';

export function useCatalogueMasters() {
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [units, setUnits] = useState<MasterUnitDto[]>([]);
  const [models, setModels] = useState<MasterModelDto[]>([]);

  const reloadMasters = useCallback(async () => {
    const [bRes, cRes, uRes, mRes] = await Promise.all([
      apiClient.catalogue.listBrands({ limit: 100 }),
      apiClient.catalogue.listCategories({ limit: 100 }),
      apiClient.masterData.listUnits({ limit: 100 }),
      apiClient.masterData.listModels({ limit: 100 }),
    ]);
    setBrands(bRes.items);
    setCategories(cRes.items);
    setUnits(uRes.items);
    setModels(mRes.items);
  }, []);

  useEffect(() => {
    void reloadMasters();
  }, [reloadMasters]);

  const addBrand = useCallback((b: BrandResponse) => {
    setBrands((prev) => (prev.some((x) => x.id === b.id) ? prev : [...prev, b]));
  }, []);

  const addCategory = useCallback((c: CategoryResponse) => {
    setCategories((prev) => (prev.some((x) => x.id === c.id) ? prev : [...prev, c]));
  }, []);

  return { brands, categories, units, models, reloadMasters, addBrand, addCategory };
}
