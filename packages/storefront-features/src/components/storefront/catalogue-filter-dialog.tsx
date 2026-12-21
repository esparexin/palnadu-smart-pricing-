'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  encodeSpecFilters,
  toggleSpecFilterValue,
  type BrandResponse,
  type CategoryResponse,
  type PublicAttributeFacet,
  type SpecFilterMap,
} from '@palnadu/contracts';
import { MobileNavDrawer } from '@palnadu/ui/mobile-nav-drawer';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { useStorefront } from '../../provider';
import { CatalogueFilterContent } from './catalogue-filter-tree';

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

  if (!open) return null;

  const hasDraft = Boolean(
    draftBrand || (categories.length > 1 && draftCategory) || Object.keys(draftSpecs).length > 0,
  );
  const applyDraft = () => {
    onApply({ category: draftCategory, brand: draftBrand, specs: draftSpecs });
    onClose();
  };
  const clearDraft = () => {
    setDraftCategory('');
    setDraftBrand('');
    setDraftSpecs({});
  };
  const btnCls =
    'touch-target min-h-[44px] flex-1 rounded-lg px-4 text-sm font-semibold sm:flex-initial';
  const footer = (
    <div className="flex items-center gap-2 sm:justify-end">
      {hasDraft && (
        <button
          type="button"
          onClick={clearDraft}
          className={`${btnCls} border border-line-strong bg-surface-card text-ink hover:bg-surface`}
        >
          Clear Filters
        </button>
      )}
      <button
        type="button"
        onClick={applyDraft}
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
      facets={draftFacets}
      selectedCategory={draftCategory}
      selectedBrand={draftBrand}
      selectedSpecs={draftSpecs}
      onSelectCategory={(slug) => {
        setDraftCategory(slug);
        setDraftBrand('');
        setDraftSpecs({});
      }}
      onSelectBrand={setDraftBrand}
      onToggleSpec={(key, value) =>
        setDraftSpecs((prev) => toggleSpecFilterValue(prev, key, value))
      }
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
          swipeStartYRef.current = e.touches[0]?.clientY ?? null;
        }}
        onTouchEnd={(e) => {
          const startY = swipeStartYRef.current;
          const endY = e.changedTouches[0]?.clientY;
          swipeStartYRef.current = null;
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
