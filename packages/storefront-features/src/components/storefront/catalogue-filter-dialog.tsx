'use client';

import React from 'react';
import type {
  BrandResponse,
  CategoryResponse,
  PublicAttributeFacet,
  SpecFilterMap,
} from '@palnadu/contracts';
import { MobileNavDrawer } from '@palnadu/ui/mobile-nav-drawer';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { CatalogueFilterContent } from './catalogue-filter-tree';
import { useFilterDialogState } from './use-filter-dialog';

interface CatalogueFilterDialogProps {
  open: boolean;
  mode: 'mobile' | 'tablet';
  categories: CategoryResponse[];
  brands: Pick<BrandResponse, 'id' | 'name' | 'slug'>[];
  initialFacets?: PublicAttributeFacet[];
  selectedCategory: string;
  selectedBrand: string;
  selectedSpecs?: SpecFilterMap;
  onApply: (next: { category: string; brand: string; specs: SpecFilterMap }) => void;
  onClose: () => void;
}

/** Adaptive filter overlay for Mobile (swipeable bottom sheet) and Tablet (right drawer). */
export function CatalogueFilterDialog({
  open,
  mode,
  categories,
  brands,
  initialFacets = [],
  selectedCategory,
  selectedBrand,
  selectedSpecs = {},
  onApply,
  onClose,
}: CatalogueFilterDialogProps) {
  const s = useFilterDialogState({
    open,
    categoriesCount: categories.length,
    initialFacets,
    selectedCategory,
    selectedBrand,
    selectedSpecs,
    onApply,
    onClose,
  });
  if (!open) return null;

  const btnCls =
    'touch-target min-h-[44px] flex-1 rounded-lg px-4 text-sm font-semibold sm:flex-initial';
  const footer = (
    <div className="flex items-center gap-2 sm:justify-end">
      {s.hasDraft && (
        <button
          type="button"
          onClick={s.clearDraft}
          className={`${btnCls} border border-line-strong bg-surface-card text-ink hover:bg-surface`}
        >
          Clear Filters
        </button>
      )}
      <button
        type="button"
        onClick={s.applyDraft}
        className={`${btnCls} bg-accent text-white hover:bg-accent-hover`}
      >
        Apply Filters
      </button>
    </div>
  );

  const treeContent = (
    <CatalogueFilterContent
      categories={categories}
      brands={brands}
      facets={s.draftFacets}
      selectedCategory={s.draftCategory}
      selectedBrand={s.draftBrand}
      selectedSpecs={s.draftSpecs}
      onSelectCategory={(slug) => {
        s.setDraftCategory(slug);
        s.setDraftBrand('');
      }}
      onSelectBrand={s.setDraftBrand}
      onToggleSpec={s.toggleSpec}
    />
  );

  if (mode === 'tablet') {
    return (
      <MobileNavDrawer open={open} title="Filters" side="right" onClose={onClose}>
        <div className="flex min-h-full flex-col justify-between gap-4">
          {treeContent}
          <div className="sticky bottom-0 border-t border-line bg-surface-card pt-3">{footer}</div>
        </div>
      </MobileNavDrawer>
    );
  }

  return (
    <WorkflowDialog title="Filters" size="md" mobileSheet onClose={onClose} footer={footer}>
      <div
        onTouchStart={(e) => {
          s.swipeStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(e) => {
          const startY = s.swipeStartYRef.current;
          const endY = e.changedTouches[0]?.clientY;
          s.swipeStartYRef.current = null;
          if (startY !== null && endY !== undefined && endY - startY > 64) onClose();
        }}
        className="space-y-3"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-line-strong" aria-hidden="true" />
        {treeContent}
      </div>
    </WorkflowDialog>
  );
}
