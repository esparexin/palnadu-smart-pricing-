'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { BrandResponse } from '@palnadu/contracts';
import { focusNextFormField } from '../../lib/form-auto-advance';

export function useBrandCombobox(
  brandId: string,
  brands: BrandResponse[],
  onBrandChange: (id: string) => void,
) {
  const selectedName = useMemo(
    () => brands.find((b) => b.id === brandId)?.name ?? '',
    [brands, brandId],
  );
  const [brandQuery, setBrandQuery] = useState(selectedName);
  const [isOpen, setIsOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBrandQuery(selectedName);
    setIsFiltering(false);
  }, [selectedName]);

  const visibleBrands = useMemo(() => {
    const q = brandQuery.trim().toLowerCase();
    if (!isFiltering || !q) return brands;
    return brands.filter((b) => b.name.toLowerCase().includes(q));
  }, [brands, brandQuery, isFiltering]);

  const clampedActiveIndex =
    isOpen && visibleBrands.length > 0
      ? Math.min(Math.max(activeIndex, -1), visibleBrands.length - 1)
      : -1;
  const activeDescendantId =
    clampedActiveIndex >= 0 && visibleBrands[clampedActiveIndex]
      ? `p-brand-option-${visibleBrands[clampedActiveIndex].id}`
      : undefined;

  const selectBrand = (brand: BrandResponse) => {
    setBrandQuery(brand.name);
    setIsFiltering(false);
    setIsOpen(false);
    setActiveIndex(-1);
    onBrandChange(brand.id);
    focusNextFormField(inputRef.current);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setBrandQuery(val);
    setIsFiltering(true);
    setIsOpen(true);
    setActiveIndex(0);
    if (!val.trim() && brandId) onBrandChange('');
  };

  const stepHighlight = (delta: 1 | -1) => {
    if (!isOpen) {
      setIsOpen(true);
      setActiveIndex(visibleBrands.length > 0 ? 0 : -1);
      return;
    }
    if (visibleBrands.length === 0) return;
    setActiveIndex((prev) =>
      delta > 0
        ? prev + 1 < visibleBrands.length
          ? prev + 1
          : 0
        : prev > 0
          ? prev - 1
          : visibleBrands.length - 1,
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
      setBrandQuery(selectedName);
      setIsFiltering(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      stepHighlight(1);
    } else if (e.key === 'ArrowUp' && isOpen) {
      e.preventDefault();
      stepHighlight(-1);
    } else if (e.key === 'Home' && isOpen && visibleBrands.length > 0) {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End' && isOpen && visibleBrands.length > 0) {
      e.preventDefault();
      setActiveIndex(visibleBrands.length - 1);
    } else if (e.key === 'Enter' && isOpen) {
      const target = visibleBrands[clampedActiveIndex >= 0 ? clampedActiveIndex : 0];
      if (target) {
        e.preventDefault();
        selectBrand(target);
      }
    }
  };

  return {
    inputRef,
    brandQuery,
    setBrandQuery,
    selectedName,
    isOpen,
    setIsOpen,
    setIsFiltering,
    setActiveIndex,
    visibleBrands,
    clampedActiveIndex,
    activeDescendantId,
    selectBrand,
    handleInputChange,
    handleKeyDown,
  };
}
