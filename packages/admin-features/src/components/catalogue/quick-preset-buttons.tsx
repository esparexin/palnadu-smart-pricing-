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
            className={`min-h-[44px] lg:min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
              active
                ? 'border border-accent bg-accent text-white'
                : 'border border-line bg-surface-card text-ink hover:border-accent hover:bg-accent-soft'
            }`}
          >
            {preset.label}
          </button>
        );
      })}
    </div>
  );
}
