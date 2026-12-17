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
  };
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
  const initialUnit = item && 'symbol' in item ? item : null;
  const initialModel = item && 'modelNumber' in item ? item : null;

  const [name, setName] = useState(item?.name ?? '');
  const [symbolOrCode, setSymbolOrCode] = useState(
    initialUnit?.symbol ?? initialModel?.modelNumber ?? '',
  );
  const [brandId, setBrandId] = useState(initialModel?.brandId ?? defaultBrandId ?? '');
  const [attrDraft, setAttrDraft] = useState<AttributeDraft>(() => initialAttributeDraft(item));
  const [attrError, setAttrError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const formId = useId();

  const validators = useMemo(
    () => ({
      name: (v: MasterValues) => {
        if (!v.name.trim()) return 'Name is required.';
        return validateSlug(slugify(v.name))
          ? 'Name must include letters or numbers.'
          : null;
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

  const actionVerb = isEditing ? 'Edit' : 'Add';
  const title =
    kind === 'models'
      ? `${actionVerb} Model`
      : kind === 'units'
        ? `${actionVerb} Unit`
        : `${actionVerb} Attribute`;
  const values: MasterValues = { name, symbolOrCode };

  const isDirty =
    kind === 'attributes'
      ? JSON.stringify(attrDraft) !== JSON.stringify(initialAttributeDraft(item))
      : name !== (item?.name ?? '') ||
        symbolOrCode !== (initialUnit?.symbol ?? initialModel?.modelNumber ?? '') ||
        brandId !== (initialModel?.brandId ?? defaultBrandId ?? '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (kind === 'attributes') {
      const check = validateAttributeDraft(attrDraft, existingAttributes, item?.id);
      if (check.error) {
        setAttrError(check.error);
        return;
      }
      setAttrError(null);
    } else if (!validation.validateForm(values)) {
      return;
    }

    const trimmed = name.trim();
    const slug = slugify(trimmed);
    setSaving(true);
    try {
      let saved: MasterDataCreatedEntity;
      if (kind === 'units') {
        const payload = { name: trimmed, symbol: symbolOrCode.trim() || trimmed, slug };
        saved = item
          ? await apiClient.masterData.updateUnit(item.id, payload)
          : await apiClient.masterData.createUnit(payload);
      } else if (kind === 'models') {
        const payload = {
          name: trimmed,
          slug,
          brandId: brandId || defaultBrandId || null,
          categoryId: initialModel?.categoryId ?? defaultCategoryId ?? null,
          modelNumber: symbolOrCode.trim() || null,
        };
        saved = item
          ? await apiClient.masterData.updateModel(item.id, payload)
          : await apiClient.masterData.createModel(payload);
      } else {
        const payload = toMasterAttributePayload(attrDraft);
        saved = item
          ? await apiClient.masterData.updateAttribute(item.id, payload)
          : await apiClient.masterData.createAttribute(payload);
      }
      notify({
        type: 'success',
        message: `${saved.name} ${isEditing ? 'updated' : 'added'}.`,
      });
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
      title={title}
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
            disabled={saving}
            autoFocus
            nameError={attrError}
          />
        ) : (
          <>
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
                  placeholder={kind === 'units' ? 'e.g. Piece' : 'e.g. Hikvision 4MP Dome'}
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
          </>
        )}
      </form>
    </WorkflowDialog>
  );
}

export function MasterDataFormModal(props: MasterDataFormModalProps) {
  if (!props.isOpen) return null;
  return (
    <MasterDataFormModalContent
      key={`${props.kind}-${props.item?.id ?? 'new'}`}
      {...props}
    />
  );
}
