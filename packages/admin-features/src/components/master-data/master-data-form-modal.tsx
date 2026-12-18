'use client';

import React, { useId, useMemo, useState } from 'react';
import {
  formatAttributeOptionsCsv,
  slugify,
  validateSlug,
  type BrandResponse,
  type MasterAttributeDto,
  type MasterModelDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { DialogFooterActions, WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import {
  AttributeFormFields,
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
} from '../catalogue/attribute-form-fields';

export type MasterDataKind = 'models' | 'units' | 'attributes';
export type MasterDataCreatedEntity = MasterModelDto | MasterUnitDto | MasterAttributeDto;

export interface MasterDataFormModalProps {
  kind: MasterDataKind;
  brands: BrandResponse[];
  units: MasterUnitDto[];
  existingAttributes?: readonly MasterAttributeDto[];
  item?: MasterDataCreatedEntity | null;
  isOpen: boolean;
  defaultBrandId?: string;
  defaultCategoryId?: string;
  onClose: () => void;
  onSaved: (saved?: MasterDataCreatedEntity) => void;
}

type MasterValues = { name: string; symbolOrCode: string };
const FIELD_IDS = { name: 'master-name', symbolOrCode: 'master-symbol-code' } as const;

function initialAttributeDraft(item?: MasterDataCreatedEntity | null): AttributeDraft {
  const attr = item && 'valueType' in item ? item : null;
  return {
    name: attr?.name ?? '',
    valueType: attr?.valueType ?? 'text',
    unitId: attr?.unitId ?? '',
    optionsCsv: attr ? formatAttributeOptionsCsv(attr.options) : '',
    conditionalRule: attr?.conditionalRule ?? null,
  };
}

async function saveMasterRecord(params: {
  kind: MasterDataKind;
  item?: MasterDataCreatedEntity | null;
  name: string;
  symbolOrCode: string;
  brandId: string;
  defaultBrandId?: string;
  defaultCategoryId?: string;
  attrDraft: AttributeDraft;
}): Promise<MasterDataCreatedEntity> {
  const trimmed = params.name.trim();
  const slug = slugify(trimmed);
  if (params.kind === 'units') {
    const payload = { name: trimmed, symbol: params.symbolOrCode.trim() || trimmed, slug };
    return params.item
      ? apiClient.masterData.updateUnit(params.item.id, payload)
      : apiClient.masterData.createUnit(payload);
  }
  if (params.kind === 'models') {
    const modelItem = params.item && 'modelNumber' in params.item ? params.item : null;
    const payload = {
      name: trimmed,
      slug,
      brandId: params.brandId || params.defaultBrandId || null,
      categoryId: modelItem?.categoryId ?? params.defaultCategoryId ?? null,
      modelNumber: params.symbolOrCode.trim() || null,
    };
    return params.item
      ? apiClient.masterData.updateModel(params.item.id, payload)
      : apiClient.masterData.createModel(payload);
  }
  const payload = toMasterAttributePayload(params.attrDraft);
  return params.item
    ? apiClient.masterData.updateAttribute(params.item.id, payload)
    : apiClient.masterData.createAttribute(payload);
}

function UnitAndModelFields({
  kind,
  name,
  symbolOrCode,
  brandId,
  brands,
  saving,
  onNameChange,
  onSymbolChange,
  onBrandChange,
  onBlur,
  getError,
}: {
  kind: 'units' | 'models';
  name: string;
  symbolOrCode: string;
  brandId: string;
  brands: readonly BrandResponse[];
  saving: boolean;
  onNameChange: (next: string) => void;
  onSymbolChange: (next: string) => void;
  onBrandChange: (next: string) => void;
  onBlur: (field: 'name' | 'symbolOrCode') => void;
  getError: (field: 'name' | 'symbolOrCode') => string | null;
}) {
  return (
    <>
      <FormField id="master-name" label="Name" required error={getError('name')}>
        {(controlProps) => (
          <input
            {...controlProps}
            autoFocus
            type="text"
            required
            disabled={saving}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            onBlur={() => onBlur('name')}
            placeholder={kind === 'units' ? 'e.g. Piece' : 'e.g. Hikvision 4MP Dome'}
            className={fieldInputClass(Boolean(getError('name')))}
          />
        )}
      </FormField>

      {kind === 'units' ? (
        <FormField id="master-symbol-code" label="Symbol" required error={getError('symbolOrCode')}>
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
              onChange={(e) => onSymbolChange(e.target.value)}
              onBlur={() => onBlur('symbolOrCode')}
              placeholder="pc, box, m"
              className={fieldInputClass(Boolean(getError('symbolOrCode')))}
            />
          )}
        </FormField>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField id="master-model-brand" label="Brand (optional)">
            {(controlProps) => (
              <select
                {...controlProps}
                disabled={saving}
                value={brandId}
                onChange={(e) => onBrandChange(e.target.value)}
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
                onChange={(e) => onSymbolChange(e.target.value)}
                placeholder="e.g. DS-2CD2143"
                className={fieldInputClass(false)}
              />
            )}
          </FormField>
        </div>
      )}
    </>
  );
}

const KIND_LABELS: Record<MasterDataKind, string> = {
  models: 'Model',
  units: 'Unit',
  attributes: 'Attribute',
};

function extractInitialMasterValues(
  item?: MasterDataCreatedEntity | null,
  defaultBrandId?: string,
) {
  const unitItem = item && 'symbol' in item ? item : null;
  const modelItem = item && 'modelNumber' in item ? item : null;
  const symbol = unitItem?.symbol ?? modelItem?.modelNumber ?? '';
  return {
    name: item?.name ?? '',
    symbol,
    brandId: modelItem?.brandId ?? defaultBrandId ?? '',
  };
}

function checkMasterDirty(params: {
  kind: MasterDataKind;
  item?: MasterDataCreatedEntity | null;
  defaultBrandId?: string;
  name: string;
  symbolOrCode: string;
  brandId: string;
  attrDraft: AttributeDraft;
}): boolean {
  if (params.kind === 'attributes') {
    return JSON.stringify(params.attrDraft) !== JSON.stringify(initialAttributeDraft(params.item));
  }
  const initial = extractInitialMasterValues(params.item, params.defaultBrandId);
  return (
    params.name !== initial.name ||
    params.symbolOrCode !== initial.symbol ||
    params.brandId !== initial.brandId
  );
}

function MasterDataFormModalContent({
  kind,
  brands,
  units,
  existingAttributes = [],
  item,
  defaultBrandId,
  defaultCategoryId,
  onClose,
  onSaved,
}: Omit<MasterDataFormModalProps, 'isOpen'>) {
  const { notify } = useNotification();
  const isEditing = Boolean(item);
  const initial = useMemo(
    () => extractInitialMasterValues(item, defaultBrandId),
    [item, defaultBrandId],
  );

  const [name, setName] = useState(initial.name);
  const [symbolOrCode, setSymbolOrCode] = useState(initial.symbol);
  const [brandId, setBrandId] = useState(initial.brandId);
  const [attrDraft, setAttrDraft] = useState<AttributeDraft>(() => initialAttributeDraft(item));
  const [attrError, setAttrError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const formId = useId();

  const validators = useMemo(
    () => ({
      name: (v: MasterValues) => {
        if (!v.name.trim()) return 'Name is required.';
        return validateSlug(slugify(v.name)) ? 'Name must include letters or numbers.' : null;
      },
      symbolOrCode: (v: MasterValues) =>
        kind === 'units' && !v.symbolOrCode.trim() ? 'Unit symbol is required.' : null,
    }),
    [kind],
  );

  const validation = useFormValidation<MasterValues, 'name' | 'symbolOrCode'>({
    validators,
    fieldIds: FIELD_IDS,
  });

  const values: MasterValues = { name, symbolOrCode };
  const isDirty = checkMasterDirty({
    kind,
    item,
    defaultBrandId,
    name,
    symbolOrCode,
    brandId,
    attrDraft,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === 'attributes') {
      const check = validateAttributeDraft(attrDraft, existingAttributes, item?.id);
      if (check.error) return setAttrError(check.error);
      setAttrError(null);
    } else if (!validation.validateForm(values)) {
      return;
    }

    setSaving(true);
    try {
      const saved = await saveMasterRecord({
        kind,
        item,
        name,
        symbolOrCode,
        brandId,
        defaultBrandId,
        defaultCategoryId,
        attrDraft,
      });
      notify({ type: 'success', message: `${saved.name} ${isEditing ? 'updated' : 'added'}.` });
      onSaved(saved);
      onClose();
    } catch (err) {
      validation.applyServerError(err, 'Unable to save record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkflowDialog
      size="sm"
      title={`${isEditing ? 'Edit' : 'Add'} ${KIND_LABELS[kind]}`}
      onClose={onClose}
      busy={saving}
      dirty={isDirty}
      footer={
        <DialogFooterActions
          formId={formId}
          busy={saving}
          submitLabel={isEditing ? 'Save Changes' : 'Save'}
          onCancel={onClose}
        />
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

        {kind === 'attributes' ? (
          <AttributeFormFields
            idPrefix="master-attr"
            draft={attrDraft}
            onChange={(patch) => {
              setAttrError(null);
              setAttrDraft((prev) => ({ ...prev, ...patch }));
            }}
            units={units}
            availableAttributes={existingAttributes}
            excludeAttributeId={item?.id}
            disabled={saving}
            autoFocus
            nameError={attrError}
          />
        ) : (
          <UnitAndModelFields
            kind={kind}
            name={name}
            symbolOrCode={symbolOrCode}
            brandId={brandId}
            brands={brands}
            saving={saving}
            onNameChange={(next) => {
              setName(next);
              validation.onFieldChange('name', { ...values, name: next });
            }}
            onSymbolChange={(next) => {
              setSymbolOrCode(next);
              validation.onFieldChange('symbolOrCode', { ...values, symbolOrCode: next });
            }}
            onBrandChange={setBrandId}
            onBlur={(field) => validation.onFieldBlur(field, values)}
            getError={validation.getError}
          />
        )}
      </form>
    </WorkflowDialog>
  );
}

export function MasterDataFormModal(props: MasterDataFormModalProps) {
  if (!props.isOpen) return null;
  return <MasterDataFormModalContent key={`${props.kind}-${props.item?.id ?? 'new'}`} {...props} />;
}
