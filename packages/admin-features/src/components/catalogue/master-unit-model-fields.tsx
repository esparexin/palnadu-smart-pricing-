'use client';

import React, { useState } from 'react';
import type { BrandResponse, MasterModelDto, MasterUnitDto } from '@palnadu/contracts';
import { MasterDataFormModal } from '../master-data/master-data-form-modal';

export interface MasterUnitModelFieldsProps {
  unit: string;
  unitId: string;
  onUnitChange: (unit: string, unitId: string) => void;
  model: string;
  modelId: string;
  onModelChange: (model: string, modelId: string) => void;
  compatibleModelIds: string[];
  onCompatibleToggle: (id: string) => void;
  units: MasterUnitDto[];
  models: MasterModelDto[];
  brands: BrandResponse[];
  brandId?: string;
  primaryCategoryId?: string;
  onMasterReload: () => Promise<void>;
  disabled?: boolean;
}

export function MasterUnitModelFields({
  unit,
  unitId,
  onUnitChange,
  model,
  modelId,
  onModelChange,
  compatibleModelIds,
  onCompatibleToggle,
  units,
  models,
  brands,
  brandId,
  primaryCategoryId,
  onMasterReload,
  disabled = false,
}: MasterUnitModelFieldsProps) {
  const [modalKind, setModalKind] = useState<'units' | 'models' | null>(null);
  const [modelTarget, setModelTarget] = useState<'primary' | 'compatible'>('primary');

  const matchingModels = models.filter((m) => !brandId || !m.brandId || m.brandId === brandId);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="p-unit-select" className="font-medium text-slate-700 text-xs">
              Unit of Measure *
            </label>
            <button
              type="button"
              disabled={disabled}
              onClick={() => setModalKind('units')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              + Add Unit
            </button>
          </div>
          <select
            id="p-unit-select"
            disabled={disabled}
            value={unitId}
            onChange={(e) => {
              const found = units.find((u) => u.id === e.target.value);
              onUnitChange(found?.symbol ?? unit ?? 'pc', e.target.value);
            }}
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
          >
            <option value="">{unit ? `Custom (${unit})` : 'Select unit...'}</option>
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.symbol})
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="p-model-select" className="font-medium text-slate-700 text-xs">
              Model (Optional)
            </label>
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setModelTarget('primary');
                setModalKind('models');
              }}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              + Add Model
            </button>
          </div>
          <select
            id="p-model-select"
            disabled={disabled}
            value={modelId}
            onChange={(e) => {
              const found = models.find((m) => m.id === e.target.value);
              onModelChange(found ? (found.modelNumber ?? found.name) : '', e.target.value);
            }}
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
          >
            <option value="">Custom / Unlinked Model</option>
            {matchingModels.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.modelNumber ? ` (${m.modelNumber})` : ''}
              </option>
            ))}
          </select>
          {!modelId && (
            <input
              id="p-model"
              type="text"
              disabled={disabled}
              value={model}
              onChange={(e) => onModelChange(e.target.value, '')}
              placeholder="Optional custom model code (e.g. DS-2CD2143)"
              className="touch-target mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
            />
          )}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <span className="font-medium text-slate-700 text-xs">Compatible Models (Optional)</span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setModelTarget('compatible');
              setModalKind('models');
            }}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            + Add Model
          </button>
        </div>
        {models.length === 0 ? (
          <p className="text-xs text-slate-400">No master models yet. Add one inline if needed.</p>
        ) : (
          <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto rounded-md border border-slate-200 bg-slate-50 p-2">
            {models.map((m) => {
              const active = compatibleModelIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onCompatibleToggle(m.id)}
                  aria-pressed={active}
                  className={`touch-target rounded px-2.5 py-1 text-xs font-medium ${active ? 'bg-emerald-600 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}
                >
                  {active ? '✓ ' : ''}
                  {m.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {modalKind && (
        <MasterDataFormModal
          key={`${modalKind}-${brandId ?? 'none'}`}
          kind={modalKind}
          brands={brands}
          units={units}
          defaultBrandId={brandId}
          defaultCategoryId={primaryCategoryId}
          isOpen
          onClose={() => setModalKind(null)}
          onSaved={(created) => {
            void onMasterReload();
            if (!created) return;
            if (modalKind === 'units' && 'symbol' in created) {
              onUnitChange(created.symbol, created.id);
            } else if (modalKind === 'models' && 'modelNumber' in created) {
              if (modelTarget === 'compatible') onCompatibleToggle(created.id);
              else onModelChange(created.modelNumber ?? created.name, created.id);
            }
          }}
        />
      )}
    </div>
  );
}
