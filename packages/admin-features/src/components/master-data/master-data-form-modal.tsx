'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  slugify,
  type BrandResponse,
  type MasterAttributeDto,
  type MasterAttributeValueType,
  type MasterModelDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';

export type MasterDataKind = 'models' | 'units' | 'attributes';
export type MasterDataCreatedEntity = MasterModelDto | MasterUnitDto | MasterAttributeDto;

type MasterValues = { name: string; symbolOrCode: string };
const FIELD_IDS = { name: 'master-name', symbolOrCode: 'master-symbol-code' } as const;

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
  const formId = useId();

  const validators = useMemo(
    () => ({
      name: (v: MasterValues) => (v.name.trim() ? null : 'Name is required.'),
      symbolOrCode: (v: MasterValues) =>
        kind === 'units' && !v.symbolOrCode.trim() ? 'Unit symbol is required.' : null,
    }),
    [kind],
  );

  const validation = useFormValidation<MasterValues, 'name' | 'symbolOrCode'>({
    validators,
    fieldIds: FIELD_IDS,
  });

  if (!isOpen) return null;

  const title = kind === 'models' ? 'Add Model' : kind === 'units' ? 'Add Unit' : 'Add Attribute';
  const values: MasterValues = { name, symbolOrCode };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.validateForm(values)) return;

    const trimmed = name.trim();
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
          unitId: valueType === 'number' && unitId ? unitId : null,
          allowMultiple: valueType === 'multi_select',
          options: valueType === 'select' || valueType === 'multi_select' ? parsedOpts : [],
        });
      }
      notify({ type: 'success', message: `${trimmed} added.` });
      setName('');
      setSymbolOrCode('');
      setOptionsCsv('');
      validation.resetValidation();
      onSaved(created);
      onClose();
    } catch (err) {
      validation.applyServerError(err, 'Unable to save record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkflowDialog
      title={title}
      onClose={onClose}
      busy={saving}
      dirty={Boolean(name || symbolOrCode || optionsCsv)}
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="touch-target rounded-md border border-slate-300 px-3.5 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={saving}
            className="touch-target rounded-md bg-emerald-700 px-4 py-2 font-semibold text-sm text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate aria-busy={saving} className="space-y-4">
        {validation.formError && (
          <InlineAlert
            tone="error"
            message={validation.formError}
            onDismiss={() => validation.setFormError(null)}
          />
        )}
        <FormField id="master-name" label="Name" required error={validation.getError('name')}>
          {(controlProps) => (
            <input
              {...controlProps}
              autoFocus
              type="text"
              required
              disabled={saving}
              value={name}
              onChange={(e) => {
                const next = e.target.value;
                setName(next);
                validation.onFieldChange('name', { ...values, name: next });
              }}
              onBlur={() => validation.onFieldBlur('name', values)}
              placeholder={
                kind === 'units'
                  ? 'e.g. Piece'
                  : kind === 'models'
                    ? 'e.g. Hikvision 4MP Dome'
                    : 'e.g. Resolution'
              }
              className={fieldInputClass(Boolean(validation.getError('name')))}
            />
          )}
        </FormField>
        {kind === 'units' && (
          <FormField
            id="master-symbol-code"
            label="Symbol"
            required
            error={validation.getError('symbolOrCode')}
          >
            {(controlProps) => (
              <input
                {...controlProps}
                type="text"
                required
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                disabled={saving}
                value={symbolOrCode}
                onChange={(e) => {
                  const next = e.target.value;
                  setSymbolOrCode(next);
                  validation.onFieldChange('symbolOrCode', { ...values, symbolOrCode: next });
                }}
                onBlur={() => validation.onFieldBlur('symbolOrCode', values)}
                placeholder="pc, box, m"
                className={fieldInputClass(Boolean(validation.getError('symbolOrCode')))}
              />
            )}
          </FormField>
        )}
        {kind === 'models' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="master-model-brand" label="Brand (optional)">
              {(controlProps) => (
                <select
                  {...controlProps}
                  disabled={saving}
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className={fieldInputClass(false)}
                >
                  <option value="">Any brand</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField id="master-symbol-code" label="Model Code (optional)">
              {(controlProps) => (
                <input
                  {...controlProps}
                  type="text"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  disabled={saving}
                  value={symbolOrCode}
                  onChange={(e) => setSymbolOrCode(e.target.value)}
                  placeholder="e.g. DS-2CD2143"
                  className={fieldInputClass(false)}
                />
              )}
            </FormField>
          </div>
        )}
        {kind === 'attributes' && (
          <>
            <FormField id="master-attr-type" label="Field Type">
              {(controlProps) => (
                <select
                  {...controlProps}
                  disabled={saving}
                  value={valueType}
                  onChange={(e) => setValueType(e.target.value as MasterAttributeValueType)}
                  className={fieldInputClass(false)}
                >
                  <option value="text">Text</option>
                  <option value="number">Number</option>
                  <option value="boolean">Yes / No</option>
                  <option value="select">Single Select</option>
                  <option value="multi_select">Multi Select</option>
                </select>
              )}
            </FormField>
            {valueType === 'number' && (
              <FormField id="master-attr-unit" label="Unit (optional)">
                {(controlProps) => (
                  <select
                    {...controlProps}
                    disabled={saving}
                    value={unitId}
                    onChange={(e) => setUnitId(e.target.value)}
                    className={fieldInputClass(false)}
                  >
                    <option value="">None</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.symbol})
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
            )}
            {(valueType === 'select' || valueType === 'multi_select') && (
              <FormField id="master-attr-options" label="Options (comma separated)">
                {(controlProps) => (
                  <input
                    {...controlProps}
                    type="text"
                    disabled={saving}
                    value={optionsCsv}
                    onChange={(e) => setOptionsCsv(e.target.value)}
                    placeholder="4MP, 8MP, 12MP"
                    className={fieldInputClass(false)}
                  />
                )}
              </FormField>
            )}
          </>
        )}
      </form>
    </WorkflowDialog>
  );
}
