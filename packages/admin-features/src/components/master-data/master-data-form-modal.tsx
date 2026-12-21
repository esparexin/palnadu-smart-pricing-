'use client';

import React, { useMemo, useState } from 'react';
import type { BrandResponse, MasterAttributeDto, MasterUnitDto } from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import type { AttributeDraft } from '../catalogue/attribute-form-fields';
import {
  buildMasterValidators,
  extractInitialMasterValues,
  initialAttributeDraft,
  MASTER_FIELD_IDS,
  validateBeforeMasterSave,
  type MasterDataCreatedEntity,
  type MasterDataKind,
  type MasterValues,
} from './master-data-form-helpers';
import { checkMasterDirty, saveMasterRecord } from './master-data-save';
import { MasterDataModalBody } from './master-data-modal-body';

export type { MasterDataCreatedEntity, MasterDataKind };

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

function MasterDataFormModalContent(props: Omit<MasterDataFormModalProps, 'isOpen'>) {
  const {
    kind,
    brands,
    units,
    existingAttributes = [],
    item,
    defaultBrandId,
    defaultCategoryId,
  } = props;
  const { notify } = useNotification();
  const isEditing = Boolean(item);
  const [fields, setFields] = useState(() => extractInitialMasterValues(item, defaultBrandId));
  const [attrDraft, setAttrDraft] = useState<AttributeDraft>(() => initialAttributeDraft(item));
  const [attrError, setAttrError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const validators = useMemo(() => buildMasterValidators(kind), [kind]);
  const validation = useFormValidation<MasterValues, 'name' | 'symbolOrCode'>({
    validators,
    fieldIds: MASTER_FIELD_IDS,
  });
  const values: MasterValues = { name: fields.name, symbolOrCode: fields.symbol };
  const isDirty = checkMasterDirty({
    ...fields,
    kind,
    item,
    defaultBrandId,
    symbolOrCode: fields.symbol,
    attrDraft,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !validateBeforeMasterSave({
        kind,
        attrDraft,
        existingAttributes,
        itemId: item?.id,
        values,
        validateForm: validation.validateForm,
        setAttrError,
      })
    )
      return;
    setSaving(true);
    try {
      const saved = await saveMasterRecord({
        ...fields,
        kind,
        item,
        symbolOrCode: fields.symbol,
        defaultBrandId,
        defaultCategoryId,
        attrDraft,
      });
      notify({ type: 'success', message: `${saved.name} ${isEditing ? 'updated' : 'added'}.` });
      props.onSaved(saved);
      props.onClose();
    } catch (err) {
      validation.applyServerError(err, 'Unable to save record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <MasterDataModalBody
      kind={kind}
      isEditing={isEditing}
      isDirty={isDirty}
      saving={saving}
      onClose={props.onClose}
      onSubmit={handleSubmit}
      formError={validation.formError}
      onClearFormError={() => validation.setFormError(null)}
      attrDraft={attrDraft}
      onAttrChange={(patch) => {
        setAttrError(null);
        setAttrDraft((prev) => ({ ...prev, ...patch }));
      }}
      attrError={attrError}
      units={units}
      existingAttributes={existingAttributes}
      excludeAttributeId={item?.id}
      values={values}
      brandId={fields.brandId}
      mpn={fields.mpn}
      barcode={fields.barcode}
      gtin={fields.gtin}
      brands={brands}
      onFieldChange={(key, val) => {
        setFields((p) => ({ ...p, [key]: val }));
        if (key === 'name' || key === 'symbol') {
          const vKey = key === 'name' ? 'name' : 'symbolOrCode';
          validation.onFieldChange(vKey, { ...values, [vKey]: val });
        }
      }}
      onBlur={(field) => validation.onFieldBlur(field, values)}
      getError={validation.getError}
    />
  );
}

export function MasterDataFormModal(props: MasterDataFormModalProps) {
  if (!props.isOpen) return null;
  return <MasterDataFormModalContent key={`${props.kind}-${props.item?.id ?? 'new'}`} {...props} />;
}
