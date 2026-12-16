'use client';

import React, { useState } from 'react';
import {
  slugify,
  type BrandResponse,
  type MasterAttributeDto,
  type MasterAttributeValueType,
  type MasterModelDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { useNotification } from '@palnadu/ui/notification-context';

export type MasterDataKind = 'models' | 'units' | 'attributes';
export type MasterDataCreatedEntity = MasterModelDto | MasterUnitDto | MasterAttributeDto;

export function MasterDataFormModal({
  kind,
  brands,
  units,
  isOpen,
  defaultBrandId,
  defaultCategoryId,
  onClose,
  onSaved,
}: {
  kind: MasterDataKind;
  brands: BrandResponse[];
  units: MasterUnitDto[];
  isOpen: boolean;
  defaultBrandId?: string;
  defaultCategoryId?: string;
  onClose: () => void;
  onSaved: (created?: MasterDataCreatedEntity) => void;
}) {
  const { notify } = useNotification();
  const [name, setName] = useState('');
  const [symbolOrCode, setSymbolOrCode] = useState('');
  const [brandId, setBrandId] = useState(defaultBrandId ?? '');
  const [valueType, setValueType] = useState<MasterAttributeValueType>('text');
  const [unitId, setUnitId] = useState('');
  const [optionsCsv, setOptionsCsv] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const title = kind === 'models' ? 'Add Model' : kind === 'units' ? 'Add Unit' : 'Add Attribute';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Name is required.');
      return;
    }
    const slug = slugify(trimmed);
    setSaving(true);
    try {
      let created: MasterDataCreatedEntity;
      if (kind === 'units') {
        created = await apiClient.masterData.createUnit({
          name: trimmed,
          symbol: symbolOrCode.trim() || trimmed,
          slug,
        });
      } else if (kind === 'models') {
        created = await apiClient.masterData.createModel({
          name: trimmed,
          slug,
          brandId: brandId || defaultBrandId || null,
          categoryId: defaultCategoryId || null,
          modelNumber: symbolOrCode.trim() || null,
        });
      } else {
        const parsedOpts = optionsCsv
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .map((label) => ({ value: slugify(label) || label.toLowerCase(), label }));
        created = await apiClient.masterData.createAttribute({
          name: trimmed,
          slug,
          valueType,
          unitId: unitId || null,
          allowMultiple: valueType === 'multi_select',
          options: valueType === 'select' || valueType === 'multi_select' ? parsedOpts : [],
        });
      }
      notify({ type: 'success', message: `${trimmed} added to shop master data.` });
      setName('');
      setSymbolOrCode('');
      setOptionsCsv('');
      onSaved(created);
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkflowDialog
      title={title}
      onClose={onClose}
      fullScreen
      busy={saving}
      dirty={Boolean(name || symbolOrCode || optionsCsv)}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-md border border-red-200 bg-red-50 p-3 text-red-800 text-sm"
          >
            {error}
          </div>
        )}
        <div>
          <label className="block font-medium text-slate-700 text-sm">Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        {kind === 'units' && (
          <div>
            <label className="block font-medium text-slate-700 text-sm">Symbol *</label>
            <input
              type="text"
              required
              value={symbolOrCode}
              onChange={(e) => setSymbolOrCode(e.target.value)}
              placeholder="pc, box, m"
              className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        )}
        {kind === 'models' && (
          <>
            <div>
              <label className="block font-medium text-slate-700 text-sm">Brand (optional)</label>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">No specific brand</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 text-sm">Model Code</label>
              <input
                type="text"
                value={symbolOrCode}
                onChange={(e) => setSymbolOrCode(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </>
        )}
        {kind === 'attributes' && (
          <>
            <div>
              <label className="block font-medium text-slate-700 text-sm">Field Type</label>
              <select
                value={valueType}
                onChange={(e) => setValueType(e.target.value as MasterAttributeValueType)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="boolean">Yes / No</option>
                <option value="select">Single Select</option>
                <option value="multi_select">Multi Select</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-slate-700 text-sm">Unit (optional)</label>
              <select
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
            {(valueType === 'select' || valueType === 'multi_select') && (
              <div>
                <label className="block font-medium text-slate-700 text-sm">
                  Options (comma separated)
                </label>
                <input
                  type="text"
                  value={optionsCsv}
                  onChange={(e) => setOptionsCsv(e.target.value)}
                  placeholder="4MP, 8MP, 12MP"
                  className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}
          </>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="touch-target rounded-md border border-slate-300 px-4 py-2 text-sm text-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="touch-target rounded-md bg-emerald-700 px-4 py-2 font-semibold text-sm text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </WorkflowDialog>
  );
}
