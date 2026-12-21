'use client';

import React from 'react';
import type { CategoryViewTab } from '../../hooks/use-categories-screen';

const TABS: ReadonlyArray<{ id: CategoryViewTab; label: string }> = [
  { id: 'active', label: 'Active Catalogue' },
  { id: 'global', label: 'Global Library' },
  { id: 'archived', label: 'Archived' },
];

export function CategoriesToolbar({
  viewTab,
  onTabChange,
  search,
  onSearchChange,
  canManage,
  hasEnabledChanges,
  isSavingEnabled,
  onExpandAll,
  onCollapseAll,
  onSaveEnabled,
}: {
  viewTab: CategoryViewTab;
  onTabChange: (tab: CategoryViewTab) => void;
  search: string;
  onSearchChange: (val: string) => void;
  canManage: boolean;
  hasEnabledChanges: boolean;
  isSavingEnabled: boolean;
  onExpandAll: () => void;
  onCollapseAll: () => void;
  onSaveEnabled: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Category views" className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={viewTab === tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`touch-target rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExpandAll}
            className="touch-target rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={onCollapseAll}
            className="touch-target rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Collapse All
          </button>
          {canManage && hasEnabledChanges && (
            <button
              type="button"
              disabled={isSavingEnabled}
              onClick={onSaveEnabled}
              className="touch-target rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSavingEnabled ? 'Saving...' : 'Save Storefront Visibility'}
            </button>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="cat-search" className="sr-only">
          Search categories
        </label>
        <input
          id="cat-search"
          type="search"
          placeholder="Search categories or subcategories..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="touch-target w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none sm:max-w-sm"
        />
      </div>
    </div>
  );
}
