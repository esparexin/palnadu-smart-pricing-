'use client';

import React from 'react';
import type { PublicProductSort } from '@palnadu/contracts';
import { CatalogueInlineSearch } from './catalogue-inline-search';
import { CatalogueSortControl } from './catalogue-sort-control';
import { CatalogueFilterTrigger } from './product-filters';

interface CatalogueDiscoveryToolbarProps {
  mode: 'mobile' | 'tablet' | 'desktop';
  hasFiltersAvailable: boolean;
  sidebarOpen: boolean;
  sheetOpen: boolean;
  activeFilterCount: number;
  sort: PublicProductSort;
  shownCount: number;
  totalCount: number;
  page: number;
  totalPages: number;
  loading: boolean;
  onSortChange: (next: PublicProductSort) => void;
  onOpenSheet: () => void;
  onShowSidebar: () => void;
}

/**
 * Contextual listing toolbar grouping inline search (tablet/desktop), adaptive filter trigger,
 * backend sorting, and live result count exclusively within product listing screens.
 */
export function CatalogueDiscoveryToolbar({
  mode,
  hasFiltersAvailable,
  sidebarOpen,
  sheetOpen,
  activeFilterCount,
  sort,
  shownCount,
  totalCount,
  page,
  totalPages,
  loading,
  onSortChange,
  onOpenSheet,
  onShowSidebar,
}: CatalogueDiscoveryToolbarProps) {
  const showDesktopOrTabletFilter =
    hasFiltersAvailable && (mode === 'tablet' || (mode === 'desktop' && !sidebarOpen));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 md:hidden">
        {hasFiltersAvailable ? (
          <CatalogueFilterTrigger
            activeCount={activeFilterCount}
            open={sheetOpen}
            onOpen={onOpenSheet}
          />
        ) : (
          <span />
        )}
        <CatalogueSortControl value={sort} onChange={onSortChange} />
      </div>

      <div className="hidden items-center justify-between gap-3 md:flex">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {showDesktopOrTabletFilter && (
            <CatalogueFilterTrigger
              activeCount={activeFilterCount}
              open={mode === 'desktop' ? sidebarOpen : sheetOpen}
              onOpen={mode === 'desktop' ? onShowSidebar : onOpenSheet}
              label={mode === 'desktop' ? 'Filters' : 'Filter'}
            />
          )}
          <CatalogueInlineSearch className="min-w-0 max-w-xl flex-1" />
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div
            role="status"
            className="hidden items-center gap-1.5 text-xs font-medium text-ink-muted lg:flex"
          >
            <span>
              {loading
                ? 'Updating products...'
                : `${shownCount} of ${totalCount} ${totalCount === 1 ? 'product' : 'products'}`}
            </span>
            {totalPages > 1 && (
              <span className="sq-tabular">
                · Page {page} of {totalPages}
              </span>
            )}
          </div>
          <CatalogueSortControl value={sort} onChange={onSortChange} />
        </div>
      </div>
    </div>
  );
}
