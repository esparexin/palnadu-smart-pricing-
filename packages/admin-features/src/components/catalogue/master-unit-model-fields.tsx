'use client';

import React, { useState } from 'react';
import { slugify, validateSlug, type MasterModelDto, type MasterUnitDto } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';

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

function InlineQuickAddUnit({
  disabled,
  onCreated,
  onCancel,
}: {
  disabled: boolean;
  onCreated: (u: MasterUnitDto) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const trimmed = name.trim();
    const sym = symbol.trim();
    const slug = slugify(trimmed);
    if (!trimmed || !sym || busy) return;
    if (validateSlug(slug)) {
      setError('Unit name must include letters or numbers.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await apiClient.masterData.createUnit({
        name: trimmed,
        symbol: sym,
        slug,
      });
      onCreated(created);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add unit');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-2 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          type="text"
          disabled={disabled || busy}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name (e.g. Box)"
          aria-label="New unit name"
          className={fieldInputClass(false, 'emerald', 'bg-white')}
        />
        <input
          type="text"
          disabled={disabled || busy}
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          placeholder="Symbol (box)"
          aria-label="New unit symbol"
          className={fieldInputClass(false, 'emerald', 'bg-white')}
        />
      </div>
      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={disabled || busy || !name.trim() || !symbol.trim()}
          onClick={() => void submit()}
          className="min-h-11 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? '...' : 'Add'}
        </button>
      </div>
    </div>
  );
}

function InlineQuickAddModel({
  brandId,
  primaryCategoryId,
  disabled,
  onCreated,
  onCancel,
}: {
  brandId?: string;
  primaryCategoryId?: string;
  disabled: boolean;
  onCreated: (m: MasterModelDto) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const trimmed = name.trim();
    const slug = slugify(trimmed);
    if (!trimmed || busy) return;
    if (validateSlug(slug)) {
      setError('Model name must include letters or numbers.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const created = await apiClient.masterData.createModel({
        name: trimmed,
        slug,
        brandId: brandId || null,
        categoryId: primaryCategoryId || null,
        modelNumber: code.trim() || null,
      });
      onCreated(created);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add model');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-2 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          type="text"
          disabled={disabled || busy}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Model name"
          aria-label="New model name"
          className={fieldInputClass(false, 'emerald', 'bg-white')}
        />
        <input
          type="text"
          disabled={disabled || busy}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code (optional)"
          aria-label="New model code"
          className={fieldInputClass(false, 'emerald', 'bg-white')}
        />
      </div>
      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={disabled || busy || !name.trim()}
          onClick={() => void submit()}
          className="min-h-11 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? '...' : 'Add'}
        </button>
      </div>
    </div>
  );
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
  primaryCategoryId,
  onMasterReload,
  disabled = false,
}: MasterUnitModelFieldsProps) {
  const [addingUnit, setAddingUnit] = useState(false);
  const [addingModel, setAddingModel] = useState(false);
  const [showCustomModel, setShowCustomModel] = useState(Boolean(!modelId && model));

  const matchingModels = models.filter((m) => !brandId || !m.brandId || m.brandId === brandId);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <FormField
            id="p-unit-select"
            label="Unit"
            rightAction={
              !addingUnit && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setAddingUnit(true)}
                  className="inline-flex min-h-[32px] items-center rounded px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                >
                  + Add Unit
                </button>
              )
            }
          >
            {(controlProps) => (
              <select
                {...controlProps}
                disabled={disabled}
                value={unitId}
                onChange={(e) => {
                  const found = units.find((u) => u.id === e.target.value);
                  onUnitChange(found?.symbol ?? (unit || 'piece'), e.target.value);
                }}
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
          {addingUnit && (
            <InlineQuickAddUnit
              disabled={disabled}
              onCancel={() => setAddingUnit(false)}
              onCreated={(created) => {
                void onMasterReload();
                onUnitChange(created.symbol, created.id);
                setAddingUnit(false);
              }}
            />
          )}
        </div>

        <div>
          <FormField
            id="p-model-select"
            label="Model (optional)"
            rightAction={
              <div className="flex items-center gap-2">
                {!modelId && !showCustomModel && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setShowCustomModel(true)}
                    className="inline-flex min-h-[32px] items-center rounded px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-800"
                  >
                    Custom
                  </button>
                )}
                {!addingModel && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setAddingModel(true)}
                    className="inline-flex min-h-[32px] items-center rounded px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                  >
                    + Add Model
                  </button>
                )}
              </div>
            }
          >
            {(controlProps) => (
              <select
                {...controlProps}
                disabled={disabled}
                value={modelId}
                onChange={(e) => {
                  const found = models.find((m) => m.id === e.target.value);
                  onModelChange(found ? (found.modelNumber ?? found.name) : '', e.target.value);
                  if (e.target.value) setShowCustomModel(false);
                }}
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
          {addingModel && (
            <InlineQuickAddModel
              brandId={brandId}
              primaryCategoryId={primaryCategoryId}
              disabled={disabled}
              onCancel={() => setAddingModel(false)}
              onCreated={(created) => {
                void onMasterReload();
                onModelChange(created.modelNumber ?? created.name, created.id);
                setShowCustomModel(false);
                setAddingModel(false);
              }}
            />
          )}
        </div>
      </div>

      {models.length > 0 && (
        <details
          open={compatibleModelIds.length > 0}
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
