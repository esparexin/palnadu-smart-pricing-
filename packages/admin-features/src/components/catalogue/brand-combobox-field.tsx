'use client';

import React from 'react';
import type { BrandResponse } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { BrandDropdownList } from './brand-dropdown-list';
import { useBrandCombobox } from './use-brand-combobox';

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
  const cb = useBrandCombobox(brandId, brands, onBrandChange);

  return (
    <FormField id="p-brand" label="Brand">
      {(controlProps) => (
        <div className="relative">
          <input
            {...controlProps}
            ref={cb.inputRef}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={cb.isOpen}
            aria-controls="p-brand-listbox"
            aria-activedescendant={cb.activeDescendantId}
            disabled={disabled}
            value={cb.brandQuery}
            onFocus={() => {
              cb.setIsOpen(true);
              cb.setIsFiltering(false);
              cb.setActiveIndex(-1);
            }}
            onClick={() => {
              cb.setIsOpen(true);
              cb.setIsFiltering(false);
            }}
            onChange={cb.handleInputChange}
            onKeyDown={cb.handleKeyDown}
            onBlur={() => {
              cb.setIsOpen(false);
              cb.setActiveIndex(-1);
              cb.setIsFiltering(false);
              cb.setBrandQuery(cb.selectedName);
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
              cb.setIsOpen((prev) => !prev);
              cb.setIsFiltering(false);
              cb.inputRef.current?.focus();
            }}
            className="absolute inset-y-0 right-0 flex w-11 min-w-[44px] items-center justify-center text-ink-muted hover:text-ink"
          >
            ▾
          </button>
          {cb.isOpen && !disabled && (
            <BrandDropdownList
              brands={cb.visibleBrands}
              selectedBrandId={brandId}
              activeIndex={cb.clampedActiveIndex}
              onSelect={cb.selectBrand}
              onClear={() => {
                cb.setBrandQuery('');
                cb.setIsFiltering(false);
                cb.setIsOpen(false);
                cb.setActiveIndex(-1);
                onBrandChange('');
              }}
            />
          )}
        </div>
      )}
    </FormField>
  );
}
