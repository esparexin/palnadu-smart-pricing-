'use client';

import { useCallback, useEffect, useState } from 'react';
import type {
  BrandResponse,
  CategoryResponse,
  FormTemplateDto,
  MasterModelDto,
  MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fetchAllPaginated } from '../lib/catalogue-pagination';

export function useCatalogueMasters() {
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [categories, setCategories] = useState<CategoryResponse[]>([]);
  const [units, setUnits] = useState<MasterUnitDto[]>([]);
  const [models, setModels] = useState<MasterModelDto[]>([]);
  const [templates, setTemplates] = useState<FormTemplateDto[]>([]);
  const [isLoadingMasters, setIsLoadingMasters] = useState(true);
  const [mastersError, setMastersError] = useState<string | null>(null);

  const reloadMasters = useCallback(async () => {
    setIsLoadingMasters(true);
    setMastersError(null);
    try {
      const [allBrands, allCategories, allUnits, allModels, allTemplates] = await Promise.all([
        fetchAllPaginated<BrandResponse>((offset, limit) =>
          apiClient.catalogue.listBrands({ limit, offset }),
        ),
        fetchAllPaginated<CategoryResponse>((offset, limit) =>
          apiClient.catalogue.listCategories({
            limit,
            offset,
            status: 'active',
            enabledOnly: true,
          }),
        ),
        fetchAllPaginated<MasterUnitDto>((offset, limit) =>
          apiClient.masterData.listUnits({ limit, offset }),
        ),
        fetchAllPaginated<MasterModelDto>((offset, limit) =>
          apiClient.masterData.listModels({ limit, offset }),
        ),
        fetchAllPaginated<FormTemplateDto>((offset, limit) =>
          apiClient.masterData.templates.list({ limit, offset }),
        ),
      ]);
      setBrands(allBrands);
      setCategories(allCategories);
      setUnits(allUnits);
      setModels(allModels);
      setTemplates(allTemplates);
    } catch (err: unknown) {
      setMastersError(err instanceof Error ? err.message : 'Failed to load brands and categories');
    } finally {
      setIsLoadingMasters(false);
    }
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

  return {
    brands,
    categories,
    units,
    models,
    templates,
    isLoadingMasters,
    mastersError,
    reloadMasters,
    addBrand,
    addCategory,
  };
}
