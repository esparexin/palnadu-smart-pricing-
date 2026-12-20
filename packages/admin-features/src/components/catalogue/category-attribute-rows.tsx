'use client';

import React from 'react';
import { MASTER_ATTRIBUTE_VALUE_TYPE_LABELS, type MasterAttributeDto } from '@palnadu/contracts';
import type { InheritedAttributeEntry } from '../../lib/category-hierarchy';

export interface MappedAttributeState {
  selected: boolean;
  isRequired: boolean;
}

export function mappedAttributesSignature(m: Map<string, MappedAttributeState>): string {
  return Array.from(m.entries())
    .filter(([, v]) => v.selected)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, v]) => `${id}:${v.isRequired ? '1' : '0'}`)
    .join('|');
}

export function InheritedAttributesNote({ inherited }: { inherited: InheritedAttributeEntry[] }) {
  if (inherited.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
      <p className="font-medium text-slate-700">Inherited from parent ({inherited.length}):</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {inherited.map(({ entry, sourceCategoryName }) => (
          <span
            key={entry.attributeId}
            title={`Inherited from ${sourceCategoryName}`}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-700"
          >
            {entry.attribute.name}
            {entry.isRequired ? ' *' : ''}
            <span className="text-slate-400">({sourceCategoryName})</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function CategoryAttributeRow({
  attr,
  selected,
  isRequired,
  isInherited,
  onToggleSelected,
  onToggleRequired,
}: {
  attr: MasterAttributeDto;
  selected: boolean;
  isRequired: boolean;
  isInherited: boolean;
  onToggleSelected: () => void;
  onToggleRequired: () => void;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 ${
        selected ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-200 bg-white'
      }`}
    >
      <label className="flex min-w-0 flex-1 items-center gap-2.5 text-sm font-medium text-slate-800">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggleSelected}
          className="h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600"
        />
        <span className="truncate">
          {attr.name}{' '}
          <span className="text-xs font-normal text-slate-500">
            · {MASTER_ATTRIBUTE_VALUE_TYPE_LABELS[attr.valueType]}
          </span>
        </span>
        {isInherited && (
          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-normal text-slate-600">
            Inherited
          </span>
        )}
      </label>
      {selected && (
        <label className="flex shrink-0 items-center gap-1.5 text-xs text-slate-700">
          <input
            type="checkbox"
            checked={isRequired}
            onChange={onToggleRequired}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          Required
        </label>
      )}
    </div>
  );
}
