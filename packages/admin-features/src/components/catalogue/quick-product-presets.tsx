'use client';

import React from 'react';
import type { CategoryResponse } from '@palnadu/contracts';

interface QuickPreset {
  id: string;
  label: string;
  categorySlugs: readonly string[];
  specDefaults: Record<string, unknown>;
}

const QUICK_PRODUCT_PRESETS: readonly QuickPreset[] = [
  {
    id: 'dome-camera',
    label: 'Dome Camera',
    categorySlugs: ['dome-cameras', 'cctv-cameras'],
    specDefaults: { 'camera-shape': 'dome', 'camera-movement': 'fixed' },
  },
  {
    id: 'bullet-camera',
    label: 'Bullet Camera',
    categorySlugs: ['bullet-cameras', 'cctv-cameras'],
    specDefaults: { 'camera-shape': 'bullet', 'camera-movement': 'fixed' },
  },
  {
    id: 'wifi-pt-camera',
    label: 'Wi-Fi / 4G Camera',
    categorySlugs: ['ptz-wifi-4g-cameras', 'cctv-cameras'],
    specDefaults: { 'camera-movement': 'pan-tilt-pt', 'camera-connectivity': ['wi-fi'] },
  },
  {
    id: 'dvr',
    label: 'DVR / XVR',
    categorySlugs: ['dvr-recorders', 'dvr-nvr-xvr'],
    specDefaults: { 'recorder-type': 'dvr' },
  },
  {
    id: 'nvr',
    label: 'NVR',
    categorySlugs: ['nvr-recorders', 'dvr-nvr-xvr'],
    specDefaults: { 'recorder-type': 'nvr' },
  },
  {
    id: 'smps',
    label: 'SMPS Power',
    categorySlugs: ['smps-power-supplies', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'smps', 'output-voltage': 12 },
  },
  {
    id: 'bnc-connector',
    label: 'BNC Connector',
    categorySlugs: ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'bnc-connector' },
  },
  {
    id: 'dc-pin',
    label: 'DC Pin',
    categorySlugs: ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'dc-pin' },
  },
  {
    id: 'network-cable',
    label: 'CCTV / Network Cable',
    categorySlugs: ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'cat6-cable' },
  },
  {
    id: 'storage',
    label: 'Storage (HDD / SD)',
    categorySlugs: ['storage-hdd-ssd-microsd', 'other-custom-products'],
    specDefaults: { 'product-subtype': 'Surveillance HDD / MicroSD' },
  },
  {
    id: 'router-switch',
    label: 'Router / Switch',
    categorySlugs: ['networking-equipment'],
    specDefaults: {},
  },
  {
    id: 'other',
    label: 'Other Item',
    categorySlugs: ['other-custom-products'],
    specDefaults: {},
  },
];

function findMatchingCategoryId(
  preset: QuickPreset,
  categories: readonly CategoryResponse[],
): string | null {
  for (const slug of preset.categorySlugs) {
    const match = categories.find((c) => c.slug === slug);
    if (match) return match.id;
  }
  return null;
}

export function QuickProductTypePicker({
  categories,
  selectedCategoryIds,
  specifications = {},
  disabled = false,
  onSelectPreset,
}: {
  categories: readonly CategoryResponse[];
  selectedCategoryIds: readonly string[];
  specifications?: Record<string, unknown>;
  disabled?: boolean;
  onSelectPreset: (categoryId: string, specDefaults: Record<string, unknown>) => void;
}) {
  const matchedPresets = QUICK_PRODUCT_PRESETS.map((preset) => ({
    preset,
    categoryId: findMatchingCategoryId(preset, categories),
  })).filter(
    (entry): entry is { preset: QuickPreset; categoryId: string } => entry.categoryId !== null,
  );

  if (matchedPresets.length === 0) return null;

  return (
    <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-xs font-semibold text-slate-700">Quick Item Setup</span>
        <span className="text-[11px] text-slate-500">
          Tap what you are adding to fill matching fields automatically
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {matchedPresets.map(({ preset, categoryId }) => {
          const catMatched = selectedCategoryIds.includes(categoryId);
          const defaultEntries = Object.entries(preset.specDefaults);
          const specMatched =
            defaultEntries.length === 0 ||
            defaultEntries.every(([k, v]) => {
              const cur = specifications[k];
              return Array.isArray(v)
                ? Array.isArray(cur) && v.every((x) => cur.includes(x))
                : cur === v;
            });
          const active = catMatched && specMatched;
          return (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectPreset(categoryId, preset.specDefaults)}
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
    </div>
  );
}
