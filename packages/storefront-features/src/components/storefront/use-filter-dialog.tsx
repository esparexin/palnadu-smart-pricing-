'use client';

import { useEffect, useRef, useState } from 'react';
import {
  encodeSpecFilters,
  toggleSpecFilterValue,
  type PublicAttributeFacet,
  type SpecFilterMap,
} from '@palnadu/contracts';
import { useStorefront } from '../../provider';

export function useFilterDialogState({
  open,
  categoriesCount,
  initialFacets,
  selectedCategory,
  selectedBrand,
  selectedSpecs,
  onApply,
  onClose,
}: {
  open: boolean;
  categoriesCount: number;
  initialFacets: PublicAttributeFacet[];
  selectedCategory: string;
  selectedBrand: string;
  selectedSpecs: SpecFilterMap;
  onApply: (next: { category: string; brand: string; specs: SpecFilterMap }) => void;
  onClose: () => void;
}) {
  const storefront = useStorefront();
  const [draftCategory, setDraftCategory] = useState(selectedCategory);
  const [draftBrand, setDraftBrand] = useState(selectedBrand);
  const [draftSpecs, setDraftSpecs] = useState<SpecFilterMap>(selectedSpecs);
  const [draftFacets, setDraftFacets] = useState<PublicAttributeFacet[]>(initialFacets);
  const swipeStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
    setDraftCategory(selectedCategory);
    setDraftBrand(selectedBrand);
    setDraftSpecs(selectedSpecs);
    setDraftFacets(initialFacets);
  }, [open, selectedCategory, selectedBrand, selectedSpecs, initialFacets]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void storefront
      .listFacets({
        categorySlug: draftCategory || undefined,
        brandSlug: draftBrand || undefined,
        specs: encodeSpecFilters(draftSpecs),
      })
      .then((res) => active && setDraftFacets(res.attributes))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [open, storefront, draftCategory, draftBrand, draftSpecs]);

  const hasDraft = Boolean(
    draftBrand || (categoriesCount > 1 && draftCategory) || Object.keys(draftSpecs).length > 0,
  );

  return {
    draftCategory,
    setDraftCategory,
    draftBrand,
    setDraftBrand,
    draftSpecs,
    draftFacets,
    hasDraft,
    swipeStartYRef,
    toggleSpec: (key: string, value: string) =>
      setDraftSpecs((prev) => toggleSpecFilterValue(prev, key, value)),
    clearDraft: () => {
      setDraftCategory('');
      setDraftBrand('');
      setDraftSpecs({});
    },
    applyDraft: () => {
      onApply({ category: draftCategory, brand: draftBrand, specs: draftSpecs });
      onClose();
    },
  };
}
