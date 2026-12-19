'use client';

import React, { useRef, useState } from 'react';
import type { MasterModelDto, MasterUnitDto } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { createSelectAutoAdvanceProps } from '../../lib/form-auto-advance';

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
  brandId,
  disabled = false,
}: MasterUnitModelFieldsProps) {
  const [showCustomModel, setShowCustomModel] = useState(Boolean(!modelId && model));
  const arrowNavRef = useRef(false);

  const matchingModels = models.filter((m) => !brandId || !m.brandId || m.brandId === brandId);
  const hasSelectableModels = matchingModels.length > 0 || Boolean(modelId);
  const unitSelectProps = createSelectAutoAdvanceProps((nextId) => {
    const found = units.find((u) => u.id === nextId);
    onUnitChange(found?.symbol ?? (unit || 'piece'), nextId);
  }, arrowNavRef);
  const modelSelectProps = createSelectAutoAdvanceProps((nextId) => {
    const found = models.find((m) => m.id === nextId);
    onModelChange(found ? (found.modelNumber ?? found.name) : '', nextId);
    if (nextId) setShowCustomModel(false);
  }, arrowNavRef);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField id="p-unit-select" label="Unit">
          {(controlProps) => (
            <select
              {...controlProps}
              disabled={disabled}
              value={unitId}
              {...unitSelectProps}
              className={fieldInputClass(false)}
            >
              <option value="">{unit ? `Default (${unit})` : 'Default (piece)'}</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.symbol})
                </option>
              ))}
            </select>
          )}
        </FormField>

        <div>
          {!hasSelectableModels ? (
            <FormField id="p-model" label="Model Number (optional)">
              {(controlProps) => (
                <input
                  {...controlProps}
                  type="text"
                  disabled={disabled}
                  value={model}
                  onChange={(e) => onModelChange(e.target.value, '')}
                  placeholder="e.g. DS-2CD2143"
                  className={fieldInputClass(false)}
                />
              )}
            </FormField>
          ) : (
            <>
              <FormField
                id="p-model-select"
                label="Model (optional)"
                rightAction={
                  !modelId &&
                  !showCustomModel && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setShowCustomModel(true)}
                      className="inline-flex min-h-[32px] items-center rounded px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-800"
                    >
                      Custom
                    </button>
                  )
                }
              >
                {(controlProps) => (
                  <select
                    {...controlProps}
                    disabled={disabled}
                    value={modelId}
                    {...modelSelectProps}
                    className={fieldInputClass(false)}
                  >
                    <option value="">None</option>
                    {matchingModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                        {m.modelNumber ? ` (${m.modelNumber})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
              {!modelId && showCustomModel && (
                <input
                  id="p-model"
                  type="text"
                  disabled={disabled}
                  value={model}
                  onChange={(e) => onModelChange(e.target.value, '')}
                  placeholder="Custom model code (e.g. DS-2CD2143)"
                  className={fieldInputClass(false, 'emerald', 'mt-2')}
                />
              )}
            </>
          )}
        </div>
      </div>

      {compatibleModelIds.length > 0 && models.length > 0 && (
        <details
          open
          className="group rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none text-xs font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
            <span>
              Compatible Models
              {compatibleModelIds.length > 0 ? ` (${compatibleModelIds.length})` : ''}
            </span>
            <span
              aria-hidden="true"
              className="text-slate-400 transition-transform group-open:rotate-180"
            >
              ▾
            </span>
          </summary>
          <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
            {models.map((m) => {
              const active = compatibleModelIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onCompatibleToggle(m.id)}
                  aria-pressed={active}
                  className={`rounded px-2.5 py-1 text-xs font-medium ${
                    active
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {active ? '✓ ' : ''}
                  {m.name}
                </button>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
