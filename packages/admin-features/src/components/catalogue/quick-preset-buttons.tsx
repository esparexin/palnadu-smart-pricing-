'use client';

import React from 'react';
import { isQuickPresetActive, type MatchedQuickPreset } from '@palnadu/contracts';

export function QuickPresetButtonsBar({
  groupPresets,
  selectedCategoryIds,
  specifications,
  disabled,
  onSelectPreset,
  onClearPreset,
}: {
  groupPresets: readonly MatchedQuickPreset[];
  selectedCategoryIds: readonly string[];
  specifications: Record<string, unknown>;
  disabled: boolean;
  onSelectPreset: (categoryId: string, specDefaults: Record<string, unknown>) => void;
  onClearPreset?: () => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5 border-t border-slate-200 pt-1.5">
      {groupPresets.map(({ preset, categoryId }) => {
        const active = isQuickPresetActive(preset, categoryId, selectedCategoryIds, specifications);
        return (
          <button
            key={preset.id}
            type="button"
            disabled={disabled}
            onClick={() =>
              active && onClearPreset
                ? onClearPreset()
                : onSelectPreset(categoryId, preset.specDefaults)
            }
            title={active && onClearPreset ? 'Click again to deselect' : undefined}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
              active
                ? 'border border-emerald-600 bg-emerald-600 text-white'
                : 'border border-slate-300 bg-white text-slate-700 hover:border-emerald-500 hover:bg-emerald-50'
            }`}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}
