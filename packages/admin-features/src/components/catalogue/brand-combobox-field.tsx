'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { BrandResponse } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { focusNextFormField } from '../../lib/form-auto-advance';
import { BrandDropdownList } from './brand-dropdown-list';

export function BrandComboboxField({
  brandId,
  brands,
  disabled,
  onBrandChange,
}: {
  brandId: string;
  brands: BrandResponse[];
  disabled: boolean;
  onBrandChange: (id: string) => void;
}) {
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

  return (
    <FormField id="p-brand" label="Brand">
      {(controlProps) => (
        <div className="relative">
          <input
            {...controlProps}
            ref={inputRef}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls="p-brand-listbox"
            aria-activedescendant={activeDescendantId}
            disabled={disabled}
            value={brandQuery}
            onFocus={() => {
              setIsOpen(true);
              setIsFiltering(false);
              setActiveIndex(-1);
            }}
            onClick={() => {
              setIsOpen(true);
              setIsFiltering(false);
            }}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              setIsOpen(false);
              setActiveIndex(-1);
              setIsFiltering(false);
              setBrandQuery(selectedName);
            }}
            placeholder="Select or type brand..."
            className={fieldInputClass(false, 'emerald', 'pr-11')}
          />
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Show brands"
            onMouseDown={(e) => {
              e.preventDefault();
              if (disabled) return;
              setIsOpen((prev) => !prev);
              setIsFiltering(false);
              inputRef.current?.focus();
            }}
            className="absolute inset-y-0 right-0 flex min-w-[44px] w-11 items-center justify-center text-ink-muted hover:text-ink"
          >
            ▾
          </button>
          {isOpen && !disabled && (
            <BrandDropdownList
              brands={visibleBrands}
              selectedBrandId={brandId}
              activeIndex={clampedActiveIndex}
              onSelect={selectBrand}
              onClear={() => {
                setBrandQuery('');
                setIsFiltering(false);
                setIsOpen(false);
                setActiveIndex(-1);
                onBrandChange('');
              }}
            />
          )}
        </div>
      )}
    </FormField>
  );
}
