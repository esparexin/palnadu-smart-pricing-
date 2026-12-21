'use client';

import React, { useId } from 'react';
import type { BrandResponse, MasterAttributeDto, MasterUnitDto } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { DialogFooterActions, WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { AttributeFormFields, type AttributeDraft } from '../catalogue/attribute-form-fields';
import {
  MASTER_KIND_LABELS,
  type MasterDataKind,
  type MasterValues,
} from './master-data-form-helpers';
import { UnitAndModelFields } from './unit-model-fields';

export function MasterDataModalBody(props: {
  kind: MasterDataKind;
  isEditing: boolean;
  isDirty: boolean;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  formError: string | null;
  onClearFormError: () => void;
  attrDraft: AttributeDraft;
  onAttrChange: (patch: Partial<AttributeDraft>) => void;
  attrError: string | null;
  units: MasterUnitDto[];
  existingAttributes: readonly MasterAttributeDto[];
  excludeAttributeId?: string;
  values: MasterValues;
  brandId: string;
  mpn: string;
  barcode: string;
  gtin: string;
  brands: BrandResponse[];
  onFieldChange: (
    field: 'name' | 'symbol' | 'brandId' | 'mpn' | 'barcode' | 'gtin',
    val: string,
  ) => void;
  onBlur: (field: 'name' | 'symbolOrCode') => void;
  getError: (field: 'name' | 'symbolOrCode') => string | null;
}) {
  const formId = useId();
  const { kind, isEditing, isDirty, saving, onClose, onSubmit } = props;

  return (
    <WorkflowDialog
      size="sm"
      title={`${isEditing ? 'Edit' : 'Add'} ${MASTER_KIND_LABELS[kind]}`}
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
      <form id={formId} onSubmit={onSubmit} noValidate aria-busy={saving} className="space-y-4">
        {props.formError && (
          <InlineAlert tone="error" message={props.formError} onDismiss={props.onClearFormError} />
        )}
        {kind === 'attributes' ? (
          <AttributeFormFields
            idPrefix="master-attr"
            draft={props.attrDraft}
            onChange={props.onAttrChange}
            units={props.units}
            availableAttributes={props.existingAttributes}
            excludeAttributeId={props.excludeAttributeId}
            disabled={saving}
            autoFocus
            nameError={props.attrError}
          />
        ) : (
          <UnitAndModelFields
            kind={kind}
            name={props.values.name}
            symbolOrCode={props.values.symbolOrCode}
            brandId={props.brandId}
            mpn={props.mpn}
            barcode={props.barcode}
            gtin={props.gtin}
            brands={props.brands}
            saving={saving}
            onNameChange={(v) => props.onFieldChange('name', v)}
            onSymbolChange={(v) => props.onFieldChange('symbol', v)}
            onBrandChange={(v) => props.onFieldChange('brandId', v)}
            onMpnChange={(v) => props.onFieldChange('mpn', v)}
            onBarcodeChange={(v) => props.onFieldChange('barcode', v)}
            onGtinChange={(v) => props.onFieldChange('gtin', v)}
            onBlur={props.onBlur}
            getError={props.getError}
          />
        )}
      </form>
    </WorkflowDialog>
  );
}
