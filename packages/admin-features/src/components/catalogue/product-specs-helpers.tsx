'use client';

import React from 'react';
import { applyFieldDefaultValues, type ResolvedProductFieldDto } from '@palnadu/contracts';
import { fieldInputClass } from '@palnadu/ui/form-field';

export const CONNECTIVITY_RECORDER_MAP: Readonly<Record<string, string>> = {
  bnc: 'dvr-xvr',
  'ethernet-ip': 'nvr-ip',
  'wi-fi-lan': 'nvr-ip',
  'wi-fi': 'standalone-app',
  'sim-4g-5g': 'standalone-app',
  'wi-fi-sim': 'standalone-app',
};

export const CAMERA_PLACEMENT_MAP: Readonly<Record<string, string>> = {
  dome: 'indoor',
  turret: 'indoor',
  cube: 'indoor',
  bullet: 'outdoor',
  ptz: 'outdoor',
};

const LEGACY_OUTDOOR_VALUES = new Set(['ip65', 'ip66', 'ip67', 'ip68', 'indoor-outdoor']);
// Hidden in form inputs because Quick Setup sets these directly; kept in resolvedFields for conditional rules.
export const HIDDEN_QUICK_TYPE_SLUGS = new Set(['camera-shape', 'cctv-accessory-type']);

export function normalizeLegacySpecs(
  fields: readonly ResolvedProductFieldDto[],
  specs: Record<string, unknown>,
): Record<string, unknown> {
  const connField = fields.find((f) => f.slug === 'camera-connectivity');
  const rawConn = specs['camera-connectivity'];
  let next = specs;
  if (connField?.valueType === 'select' && Array.isArray(rawConn)) {
    const items = rawConn.map(String);
    const mapped =
      items.includes('wi-fi') && items.includes('ethernet-ip')
        ? 'wi-fi-lan'
        : items.includes('wi-fi') && items.includes('sim-4g-5g')
          ? 'wi-fi-sim'
          : (items[0] ?? '');
    next = { ...next, 'camera-connectivity': mapped };
  }
  const wpField = fields.find((f) => f.slug === 'weatherproof-rating');
  const rawWp = next['weatherproof-rating'];
  if (
    wpField &&
    typeof rawWp === 'string' &&
    LEGACY_OUTDOOR_VALUES.has(rawWp) &&
    !wpField.options.some((o) => o.value === rawWp)
  ) {
    next = { ...next, 'weatherproof-rating': 'outdoor' };
  }
  return applyFieldDefaultValues(fields, next);
}

export function CustomSpecsDetails({
  entries,
  specifications,
  disabled,
  onChange,
}: {
  entries: Array<[string, unknown]>;
  specifications: Record<string, unknown>;
  disabled: boolean;
  onChange: (next: Record<string, unknown>) => void;
}) {
  if (entries.length === 0) return null;
  return (
    <details className="group rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none text-xs font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
        <span>Other Saved Specs ({entries.length})</span>
        <span
          aria-hidden="true"
          className="text-slate-400 transition-transform group-open:rotate-180"
        >
          ▾
        </span>
      </summary>
      <div className="mt-2.5 space-y-2">
        {entries.map(([k, v]) => (
          <div key={k} className="flex items-center gap-2 text-xs">
            <span className="font-mono font-semibold text-slate-700">{k}:</span>
            <input
              type="text"
              disabled={disabled}
              value={String(v ?? '')}
              onChange={(e) => onChange({ ...specifications, [k]: e.target.value })}
              className={fieldInputClass(false, 'emerald', 'flex-1')}
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                const copy = { ...specifications };
                delete copy[k];
                onChange(copy);
              }}
              className="min-h-11 px-2 py-1 font-medium text-red-600"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </details>
  );
}
