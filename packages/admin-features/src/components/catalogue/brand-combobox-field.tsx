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

  const selectBrand = (brand: BrandResponse) => {
    setBrandQuery(brand.name);
    setIsFiltering(false);
    setIsOpen(false);
    onBrandChange(brand.id);
    focusNextFormField(inputRef.current);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setBrandQuery(val);
    setIsFiltering(true);
    setIsOpen(true);
    if (!val.trim() && brandId) onBrandChange('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setBrandQuery(selectedName);
      setIsFiltering(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      setIsOpen(true);
      return;
    }
    if (e.key === 'Enter' && isOpen && visibleBrands[0]) {
      e.preventDefault();
      selectBrand(visibleBrands[0]);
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
            disabled={disabled}
            value={brandQuery}
            onFocus={() => {
              setIsOpen(true);
              setIsFiltering(false);
            }}
            onClick={() => {
              setIsOpen(true);
              setIsFiltering(false);
            }}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              setIsOpen(false);
              setIsFiltering(false);
              setBrandQuery(selectedName);
            }}
            placeholder="Select or type brand..."
            className={fieldInputClass(false, 'emerald', 'pr-9')}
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
            className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-slate-400 hover:text-slate-700"
          >
            ▾
          </button>
          {isOpen && !disabled && (
            <BrandDropdownList
              brands={visibleBrands}
              selectedBrandId={brandId}
              onSelect={selectBrand}
              onClear={() => {
                setBrandQuery('');
                setIsFiltering(false);
                setIsOpen(false);
                onBrandChange('');
              }}
            />
          )}
        </div>
      )}
    </FormField>
  );
}
