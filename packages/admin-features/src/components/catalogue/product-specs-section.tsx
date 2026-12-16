'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  type BrandResponse,
  type CategoryAttributeDto,
  type CategoryResponse,
  type MasterAttributeDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { isConditionalRuleSatisfied, mergeCategoryAttributes } from '../../lib/dynamic-specs';
import { MasterDataFormModal } from '../master-data/master-data-form-modal';
import { DynamicSpecField } from './dynamic-spec-field';

export function ProductSpecsSection({
  selectedCategoryIds,
  categories,
  units,
  brands,
  specifications,
  onChange,
  onAttributesLoaded,
  disabled = false,
}: {
  selectedCategoryIds: string[];
  categories: CategoryResponse[];
  units: MasterUnitDto[];
  brands: BrandResponse[];
  specifications: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  onAttributesLoaded?: (attrs: CategoryAttributeDto[]) => void;
  disabled?: boolean;
}) {
  const cacheRef = useRef(new Map<string, CategoryAttributeDto[]>());
  const [mergedAttrs, setMergedAttrs] = useState<CategoryAttributeDto[]>([]);
  const [extraAttrs, setExtraAttrs] = useState<CategoryAttributeDto[]>([]);
  const [attrModalOpen, setAttrModalOpen] = useState(false);
  const [customKey, setCustomKey] = useState('');
  const [customVal, setCustomVal] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      const missing = selectedCategoryIds.filter((id) => !cacheRef.current.has(id));
      await Promise.all(
        missing.map(async (id) => {
          const res = await apiClient.masterData.getCategoryAttributes(id);
          cacheRef.current.set(id, res.items);
        }),
      );
      if (!active) return;
      const merged = mergeCategoryAttributes([
        ...selectedCategoryIds.map((id) => cacheRef.current.get(id) ?? []),
        extraAttrs,
      ]);
      setMergedAttrs(merged);
      onAttributesLoaded?.(merged);
    };
    void load();
    return () => {
      active = false;
    };
  }, [selectedCategoryIds, extraAttrs, onAttributesLoaded]);

  const unitMap = new Map(units.map((u) => [u.id, u.symbol]));
  const attrSlugs = new Set(mergedAttrs.map((a) => a.attribute.slug));
  const customEntries = Object.entries(specifications).filter(([k]) => !attrSlugs.has(k));

  const handleInlineAttributeCreated = async (created: MasterAttributeDto) => {
    const primaryCat = categories.find((c) => selectedCategoryIds.includes(c.id));
    if (primaryCat && primaryCat.scope !== 'global') {
      const existing = cacheRef.current.get(primaryCat.id) ?? [];
      const res = await apiClient.masterData.setCategoryAttributes(primaryCat.id, [
        ...existing.map((e) => ({
          attributeId: e.attributeId,
          isRequired: e.isRequired,
          sortOrder: e.sortOrder,
        })),
        { attributeId: created.id, isRequired: false, sortOrder: existing.length },
      ]);
      cacheRef.current.set(primaryCat.id, res.items);
    }
    setExtraAttrs((prev) => [
      ...prev,
      { attributeId: created.id, isRequired: false, sortOrder: 99, attribute: created },
    ]);
  };

  const addCustomSpec = () => {
    const k = customKey.trim();
    if (!k) return;
    onChange({ ...specifications, [k]: customVal.trim() });
    setCustomKey('');
    setCustomVal('');
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <h2 className="font-semibold text-base text-slate-900">Specifications &amp; Attributes</h2>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setAttrModalOpen(true)}
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
        >
          + Add Attribute
        </button>
      </div>

      {mergedAttrs.length === 0 ? (
        <p className="text-xs text-slate-500">
          Select categories above to show mapped specification fields, or add a custom specification
          below.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {mergedAttrs
            .filter((entry) =>
              isConditionalRuleSatisfied(entry.attribute.conditionalRule, specifications),
            )
            .map((entry) => (
              <DynamicSpecField
                key={entry.attributeId}
                entry={entry}
                value={specifications[entry.attribute.slug]}
                unitSymbol={
                  entry.attribute.unitId ? unitMap.get(entry.attribute.unitId) : undefined
                }
                disabled={disabled}
                onChange={(next) => onChange({ ...specifications, [entry.attribute.slug]: next })}
              />
            ))}
        </div>
      )}

      <div className="space-y-2 border-t border-slate-100 pt-3">
        <span className="block font-medium text-slate-700 text-xs">
          Product-Specific Custom Specifications
        </span>
        {customEntries.map(([k, v]) => (
          <div key={k} className="flex items-center gap-2 text-xs">
            <span className="font-mono font-semibold text-slate-700">{k}:</span>
            <input
              type="text"
              disabled={disabled}
              value={String(v ?? '')}
              onChange={(e) => onChange({ ...specifications, [k]: e.target.value })}
              className="touch-target flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                const copy = { ...specifications };
                delete copy[k];
                onChange(copy);
              }}
              className="text-red-600 px-2 py-1 font-medium"
            >
              Remove
            </button>
          </div>
        ))}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            disabled={disabled}
            value={customKey}
            onChange={(e) => setCustomKey(e.target.value)}
            placeholder="Spec name (e.g. Warranty)"
            className="touch-target flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            disabled={disabled}
            value={customVal}
            onChange={(e) => setCustomVal(e.target.value)}
            placeholder="Value (e.g. 2 Years)"
            className="touch-target flex-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
          />
          <button
            type="button"
            disabled={disabled || !customKey.trim()}
            onClick={addCustomSpec}
            className="touch-target rounded-md border border-slate-300 px-3 py-1.5 font-medium text-xs text-slate-700 disabled:opacity-40"
          >
            + Add Spec
          </button>
        </div>
      </div>

      {attrModalOpen && (
        <MasterDataFormModal
          kind="attributes"
          brands={brands}
          units={units}
          isOpen
          onClose={() => setAttrModalOpen(false)}
          onSaved={(created) => {
            if (created && 'valueType' in created) {
              void handleInlineAttributeCreated(created);
            }
          }}
        />
      )}
    </div>
  );
}
