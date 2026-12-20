'use client';

import React from 'react';
import type { BrandResponse } from '@palnadu/contracts';

export function BrandDropdownList({
  brands,
  selectedBrandId,
  activeIndex = -1,
  onSelect,
  onClear,
}: {
  brands: readonly BrandResponse[];
  selectedBrandId: string;
  activeIndex?: number;
  onSelect: (brand: BrandResponse) => void;
  onClear: () => void;
}) {
  return (
    <ul
      id="p-brand-listbox"
      role="listbox"
      className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
    >
      {selectedBrandId && (
        <li role="option" aria-selected={false}>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              onClear();
            }}
            className="flex w-full items-center px-3 py-2 text-left text-xs font-medium text-slate-500 hover:bg-slate-50"
          >
            Clear brand (No Brand)
          </button>
        </li>
      )}
      {brands.length === 0 ? (
        <li className="px-3 py-2 text-xs text-slate-500">No matching brands.</li>
      ) : (
        brands.map((b, idx) => {
          const selected = b.id === selectedBrandId;
          const highlighted = idx === activeIndex;
          return (
            <li
              key={b.id}
              id={`p-brand-option-${b.id}`}
              role="option"
              aria-selected={selected || highlighted}
            >
              <button
                type="button"
                tabIndex={-1}
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(b);
                }}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm ${
                  selected || highlighted
                    ? 'bg-accent-soft font-semibold text-accent'
                    : 'text-ink hover:bg-surface'
                }`}
              >
                <span className="truncate">{b.name}</span>
                {selected && <span className="text-xs text-accent">✓</span>}
              </button>
            </li>
          );
        })
      )}
    </ul>
  );
}
