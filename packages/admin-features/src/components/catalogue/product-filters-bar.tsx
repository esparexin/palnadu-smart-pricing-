'use client';

import React from 'react';
import type { BrandResponse } from '@palnadu/contracts';
import { fieldInputClass } from '@palnadu/ui/form-field';

export interface ProductFiltersBarProps {
  search: string;
  onSearchChange: (search: string) => void;
  selectedBrand: string;
  onBrandChange: (brandId: string) => void;
  brands: BrandResponse[];
  selectedStatus: string;
  onStatusChange: (status: string) => void;
}

export function ProductFiltersBar({
  search,
  onSearchChange,
  selectedBrand,
  onBrandChange,
  brands,
  selectedStatus,
  onStatusChange,
}: ProductFiltersBarProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <input
        type="search"
        placeholder="Search by name, model or slug..."
        aria-label="Search products"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        className={fieldInputClass(false, 'emerald', 'bg-white')}
      />
      <select
        aria-label="Filter by brand"
        value={selectedBrand}
        onChange={(e) => onBrandChange(e.target.value)}
        className={fieldInputClass(false, 'emerald', 'bg-white')}
      >
        <option value="">All Brands</option>
        {brands.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by status"
        value={selectedStatus}
        onChange={(e) => onStatusChange(e.target.value)}
        className={fieldInputClass(false, 'emerald', 'bg-white')}
      >
        <option value="">All Publication Statuses</option>
        <option value="draft">Draft (Private)</option>
        <option value="published">Published (Storefront Active)</option>
        <option value="archived">Archived (Inactive)</option>
      </select>
    </div>
  );
}
