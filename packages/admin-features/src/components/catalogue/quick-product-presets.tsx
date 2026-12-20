'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  inferProductGroupFromSelection,
  PRODUCT_GROUPS,
  resolveMatchedQuickPresets,
  type CategoryResponse,
  type ProductGroupId,
} from '@palnadu/contracts';
import { QuickPresetButtonsBar } from './quick-preset-buttons';

export function QuickProductTypePicker({
  categories,
  selectedCategoryIds,
  specifications = {},
  selectedGroup: controlledGroup,
  onGroupChange,
  disabled = false,
  onSelectPreset,
  onClearPreset,
}: {
  categories: readonly CategoryResponse[];
  selectedCategoryIds: readonly string[];
  specifications?: Record<string, unknown>;
  selectedGroup?: ProductGroupId | null;
  onGroupChange?: (group: ProductGroupId | null) => void;
  disabled?: boolean;
  onSelectPreset: (categoryId: string, specDefaults: Record<string, unknown>) => void;
  onClearPreset?: () => void;
}) {
  const matchedPresets = useMemo(() => resolveMatchedQuickPresets(categories), [categories]);
  const selectionSignature = `${selectedCategoryIds.join(',')}|${JSON.stringify(specifications)}`;
  const [uncontrolledGroup, setUncontrolledGroup] = useState<ProductGroupId | null>(() =>
    inferProductGroupFromSelection(matchedPresets, selectedCategoryIds, categories, specifications),
  );
  const selectedGroup = controlledGroup !== undefined ? controlledGroup : uncontrolledGroup;
  const updateGroup = onGroupChange ?? setUncontrolledGroup;
  const lastSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastSignatureRef.current === selectionSignature) return;
    lastSignatureRef.current = selectionSignature;
    const inferred = inferProductGroupFromSelection(
      matchedPresets,
      selectedCategoryIds,
      categories,
      specifications,
    );
    if (inferred) updateGroup(inferred);
  }, [
    selectionSignature,
    matchedPresets,
    selectedCategoryIds,
    categories,
    specifications,
    updateGroup,
  ]);

  if (matchedPresets.length === 0) return null;

  const groupPresets = selectedGroup
    ? matchedPresets.filter((entry) => entry.preset.group === selectedGroup)
    : [];

  return (
    <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-700">
          What kind of product is this?
        </span>
        <div className="flex items-center gap-3">
          {selectedCategoryIds.length > 0 && onClearPreset && (
            <button
              type="button"
              disabled={disabled}
              onClick={onClearPreset}
              className="text-[11px] font-medium text-red-600 hover:text-red-700"
            >
              Clear selection
            </button>
          )}
          {selectedGroup && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => updateGroup(null)}
              className="text-[11px] font-medium text-slate-500 hover:text-slate-800"
            >
              Hide
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {PRODUCT_GROUPS.map((grp) => {
          const active = selectedGroup === grp.id;
          return (
            <button
              key={grp.id}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => updateGroup(grp.id)}
              className={`min-h-[44px] lg:min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                active
                  ? 'bg-slate-800 text-white'
                  : 'border border-line bg-surface-card text-ink hover:border-slate-400 hover:bg-surface'
              }`}
            >
              {grp.label}
            </button>
          );
        })}
      </div>

      {selectedGroup && groupPresets.length > 0 && (
        <QuickPresetButtonsBar
          groupPresets={groupPresets}
          selectedCategoryIds={selectedCategoryIds}
          specifications={specifications}
          disabled={disabled}
          onSelectPreset={onSelectPreset}
          onClearPreset={onClearPreset}
        />
      )}
    </div>
  );
}
