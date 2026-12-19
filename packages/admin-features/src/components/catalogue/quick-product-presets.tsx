'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getCategoryAncestorChain, type CategoryResponse } from '@palnadu/contracts';

export type ProductGroupId = 'cctv-cameras' | 'cctv-accessories' | 'it-mobile' | 'network-other';

interface QuickPreset {
  id: string;
  group: ProductGroupId;
  label: string;
  categorySlugs: readonly string[];
  specDefaults: Record<string, unknown>;
}

const PRODUCT_GROUPS: ReadonlyArray<{ id: ProductGroupId; label: string }> = [
  { id: 'cctv-cameras', label: 'CCTV Cameras & Recorders' },
  { id: 'cctv-accessories', label: 'CCTV Accessories & Power' },
  { id: 'it-mobile', label: 'Computers, Mobiles & Printers' },
  { id: 'network-other', label: 'Networking, Storage & Other' },
];

const QUICK_PRODUCT_PRESETS: readonly QuickPreset[] = [
  {
    id: 'dome-camera',
    group: 'cctv-cameras',
    label: 'Dome Camera',
    categorySlugs: ['dome-cameras', 'cctv-cameras'],
    specDefaults: {
      'camera-shape': 'dome',
      'camera-connectivity': 'bnc',
      'recorder-compatibility': 'dvr-xvr',
      'weatherproof-rating': 'indoor',
    },
  },
  {
    id: 'bullet-camera',
    group: 'cctv-cameras',
    label: 'Bullet Camera',
    categorySlugs: ['bullet-cameras', 'cctv-cameras'],
    specDefaults: {
      'camera-shape': 'bullet',
      'camera-connectivity': 'bnc',
      'recorder-compatibility': 'dvr-xvr',
      'weatherproof-rating': 'outdoor',
    },
  },
  {
    id: 'ptz-camera',
    group: 'cctv-cameras',
    label: 'PTZ Camera',
    categorySlugs: ['ptz-wifi-4g-cameras', 'cctv-cameras'],
    specDefaults: { 'camera-shape': 'ptz' },
  },
  {
    id: 'wifi-pt-camera',
    group: 'cctv-cameras',
    label: 'Wi-Fi / 4G Camera',
    categorySlugs: ['ptz-wifi-4g-cameras', 'cctv-cameras'],
    specDefaults: {
      'camera-connectivity': 'wi-fi',
      'recorder-compatibility': 'standalone-app',
    },
  },
  {
    id: 'dvr',
    group: 'cctv-cameras',
    label: 'DVR / XVR',
    categorySlugs: ['dvr-recorders', 'dvr-nvr-xvr'],
    specDefaults: { 'recorder-type': 'dvr' },
  },
  {
    id: 'nvr',
    group: 'cctv-cameras',
    label: 'NVR',
    categorySlugs: ['nvr-recorders', 'dvr-nvr-xvr'],
    specDefaults: { 'recorder-type': 'nvr' },
  },
  {
    id: 'cctv-poe-switch',
    group: 'cctv-accessories',
    label: 'PoE Switch',
    categorySlugs: ['networking-equipment'],
    specDefaults: { 'network-device-type': 'switch', 'port-speed': '100m' },
  },
  {
    id: 'smps',
    group: 'cctv-accessories',
    label: 'SMPS Power',
    categorySlugs: ['smps-power-supplies', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'smps', 'output-voltage': 12 },
  },
  {
    id: 'dc-adapter',
    group: 'cctv-accessories',
    label: 'DC Adapter',
    categorySlugs: ['smps-power-supplies', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'dc-adapter', 'output-voltage': 12 },
  },
  {
    id: 'bnc-connector',
    group: 'cctv-accessories',
    label: 'BNC Connector',
    categorySlugs: ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'bnc-connector' },
  },
  {
    id: 'dc-pin',
    group: 'cctv-accessories',
    label: 'DC Pin',
    categorySlugs: ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'dc-pin' },
  },
  {
    id: 'coaxial-cable',
    group: 'cctv-accessories',
    label: '3+1 CCTV Cable',
    categorySlugs: ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'coaxial-cable' },
  },
  {
    id: 'cctv-cable',
    group: 'cctv-accessories',
    label: 'Network / Cat6 Cable',
    categorySlugs: ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'cat6-cable' },
  },
  {
    id: 'hdmi-cable',
    group: 'cctv-accessories',
    label: 'HDMI Cable',
    categorySlugs: ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'hdmi-cable' },
  },
  {
    id: 'pvc-box',
    group: 'cctv-accessories',
    label: 'PVC Box',
    categorySlugs: ['cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'pvc-box' },
  },
  {
    id: 'cctv-rack',
    group: 'cctv-accessories',
    label: 'DVR / Network Rack',
    categorySlugs: ['cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'rack' },
  },
  {
    id: 'wall-mount',
    group: 'cctv-accessories',
    label: 'Wall Mount',
    categorySlugs: ['cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'wall-mount' },
  },
  {
    id: 'video-balun',
    group: 'cctv-accessories',
    label: 'Video Balun',
    categorySlugs: ['bnc-dc-connectors', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'balun' },
  },
  {
    id: 'cctv-monitor',
    group: 'cctv-accessories',
    label: 'Monitor',
    categorySlugs: ['other-custom-products'],
    specDefaults: { 'product-subtype': 'CCTV Monitor' },
  },
  {
    id: 'cctv-storage',
    group: 'cctv-accessories',
    label: 'Surveillance HDD / SD',
    categorySlugs: ['storage-hdd-ssd-microsd', 'other-custom-products'],
    specDefaults: { 'product-subtype': 'Surveillance HDD / MicroSD' },
  },
  {
    id: 'laptop-desktop',
    group: 'it-mobile',
    label: 'Laptop / Desktop',
    categorySlugs: ['laptops-desktops'],
    specDefaults: { 'system-type': 'laptop' },
  },
  {
    id: 'laptop-spare',
    group: 'it-mobile',
    label: 'Laptop Spare Part',
    categorySlugs: ['laptop-spare-parts'],
    specDefaults: {},
  },
  {
    id: 'mobile-spare',
    group: 'it-mobile',
    label: 'Mobile / Spare Part',
    categorySlugs: ['mobiles-mobile-spare-parts'],
    specDefaults: {},
  },
  {
    id: 'printer',
    group: 'it-mobile',
    label: 'Printer / Spare Part',
    categorySlugs: ['printers-printer-spare-parts'],
    specDefaults: {},
  },
  {
    id: 'router-switch',
    group: 'network-other',
    label: 'Router / Switch',
    categorySlugs: ['networking-equipment'],
    specDefaults: {},
  },
  {
    id: 'lan-cable',
    group: 'network-other',
    label: 'Network Cable (Cat6)',
    categorySlugs: ['cctv-network-cables', 'cctv-accessories-power-connectors'],
    specDefaults: { 'cctv-accessory-type': 'cat6-cable' },
  },
  {
    id: 'storage',
    group: 'network-other',
    label: 'Storage (HDD / SSD / SD)',
    categorySlugs: ['storage-hdd-ssd-microsd', 'other-custom-products'],
    specDefaults: { 'product-subtype': 'Surveillance HDD / SSD / MicroSD' },
  },
  {
    id: 'other',
    group: 'network-other',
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

function isPresetActive(
  preset: QuickPreset,
  categoryId: string,
  selectedCategoryIds: readonly string[],
  specifications: Record<string, unknown>,
): boolean {
  if (!selectedCategoryIds.includes(categoryId)) return false;
  return Object.entries(preset.specDefaults).every(([k, v]) => {
    const cur = specifications[k];
    return Array.isArray(v) ? Array.isArray(cur) && v.every((x) => cur.includes(x)) : cur === v;
  });
}

function inferGroupFromSelection(
  entries: ReadonlyArray<{ preset: QuickPreset; categoryId: string }>,
  selectedCategoryIds: readonly string[],
  categories: readonly CategoryResponse[],
  specifications: Record<string, unknown>,
): ProductGroupId | null {
  if (selectedCategoryIds.length === 0) return null;
  const exactSpecMatch = entries.find((e) =>
    isPresetActive(e.preset, e.categoryId, selectedCategoryIds, specifications),
  );
  if (exactSpecMatch) return exactSpecMatch.preset.group;
  const branchIds = new Set(
    selectedCategoryIds.flatMap((id) => getCategoryAncestorChain(id, categories).map((c) => c.id)),
  );
  const direct = entries.find(
    (e) => selectedCategoryIds.includes(e.categoryId) || branchIds.has(e.categoryId),
  );
  return direct ? direct.preset.group : null;
}

export function getRelatedCategoryIds(
  group: ProductGroupId | null,
  categories: readonly CategoryResponse[],
  selectedCategoryIds: readonly string[],
): Set<string> | null {
  if (!group) return null;
  const allowedSlugs = new Set(
    QUICK_PRODUCT_PRESETS.filter((p) => p.group === group).flatMap((p) => p.categorySlugs),
  );
  const ids = new Set<string>(selectedCategoryIds);
  for (const cat of categories) {
    if (allowedSlugs.has(cat.slug)) ids.add(cat.id);
  }
  let added = true;
  while (added) {
    added = false;
    for (const cat of categories) {
      if (cat.parentId && ids.has(cat.parentId) && !ids.has(cat.id)) {
        ids.add(cat.id);
        added = true;
      }
    }
  }
  return ids;
}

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
  const matchedPresets = useMemo(
    () =>
      QUICK_PRODUCT_PRESETS.map((preset) => ({
        preset,
        categoryId: findMatchingCategoryId(preset, categories),
      })).filter(
        (entry): entry is { preset: QuickPreset; categoryId: string } => entry.categoryId !== null,
      ),
    [categories],
  );

  const selectionSignature = `${selectedCategoryIds.join(',')}|${JSON.stringify(specifications)}`;
  const [uncontrolledGroup, setUncontrolledGroup] = useState<ProductGroupId | null>(() =>
    inferGroupFromSelection(matchedPresets, selectedCategoryIds, categories, specifications),
  );
  const selectedGroup = controlledGroup !== undefined ? controlledGroup : uncontrolledGroup;
  const updateGroup = onGroupChange ?? setUncontrolledGroup;
  const lastSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastSignatureRef.current === selectionSignature) return;
    lastSignatureRef.current = selectionSignature;
    const inferred = inferGroupFromSelection(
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
    <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800">What kind of product is this?</span>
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
              Hide quick setup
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
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'bg-slate-800 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-100'
              }`}
            >
              {grp.label}
            </button>
          );
        })}
      </div>

      {selectedGroup && groupPresets.length > 0 && (
        <div className="border-t border-slate-200 pt-2">
          <p className="mb-1.5 text-[11px] font-medium text-slate-600">Select item type:</p>
          <div className="flex flex-wrap gap-1.5">
            {groupPresets.map(({ preset, categoryId }) => {
              const active = isPresetActive(
                preset,
                categoryId,
                selectedCategoryIds,
                specifications,
              );
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    if (active && onClearPreset) {
                      onClearPreset();
                    } else {
                      onSelectPreset(categoryId, preset.specDefaults);
                    }
                  }}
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
        </div>
      )}
    </div>
  );
}
