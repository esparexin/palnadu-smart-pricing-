'use client';

import React from 'react';
import type {
  BrandResponse,
  CategoryResponse,
  FormTemplateDto,
  MasterAttributeDto,
  MasterUnitDto,
} from '@palnadu/contracts';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import {
  MasterDataFormModal,
  type MasterDataCreatedEntity,
  type MasterDataKind,
} from './master-data-form-modal';
import { MASTER_DATA_KIND_LABEL } from './master-data-helpers';
import type { MasterDataListRow } from './master-data-lists';
import { TemplateEditorModal, type TemplateModalMode } from './template-editor-modal';

export function MasterDataDialogs(props: {
  activeKind: MasterDataKind;
  pendingDelete: MasterDataListRow | null;
  pendingDeleteTemplate: FormTemplateDto | null;
  isDeleting: boolean;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDeleteTemplate: () => void;
  onCancelDeleteTemplate: () => void;
  tplModal: { open: boolean; mode: TemplateModalMode; template: FormTemplateDto | null };
  onCloseTemplateModal: () => void;
  categories: CategoryResponse[];
  attributes: MasterAttributeDto[];
  units: MasterUnitDto[];
  brands: BrandResponse[];
  editingItem: MasterDataCreatedEntity | null;
  modalOpen: boolean;
  onCloseFormModal: () => void;
  onReload: () => void;
  onAttributeCreated: (attr: MasterAttributeDto) => void;
}) {
  const {
    activeKind,
    pendingDelete,
    pendingDeleteTemplate,
    isDeleting,
    onConfirmDelete,
    onCancelDelete,
    onConfirmDeleteTemplate,
    onCancelDeleteTemplate,
    tplModal,
    onCloseTemplateModal,
    categories,
    attributes,
    units,
    brands,
    editingItem,
    modalOpen,
    onCloseFormModal,
    onReload,
    onAttributeCreated,
  } = props;
  return (
    <>
      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title={`Delete ${MASTER_DATA_KIND_LABEL[activeKind]}`}
        message={pendingDelete ? `Are you sure you want to delete "${pendingDelete.title}"?` : ''}
        confirmLabel={`Delete ${MASTER_DATA_KIND_LABEL[activeKind]}`}
        busy={isDeleting}
        onConfirm={onConfirmDelete}
        onCancel={onCancelDelete}
      />
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteTemplate)}
        title="Delete Template"
        message={
          pendingDeleteTemplate
            ? `Are you sure you want to delete "${pendingDeleteTemplate.name}"? Existing product specifications are preserved.`
            : ''
        }
        confirmLabel="Delete Template"
        busy={isDeleting}
        onConfirm={onConfirmDeleteTemplate}
        onCancel={onCancelDeleteTemplate}
      />
      <TemplateEditorModal
        isOpen={tplModal.open}
        mode={tplModal.mode}
        template={tplModal.template}
        categories={categories}
        attributes={attributes}
        units={units}
        onClose={onCloseTemplateModal}
        onSaved={onReload}
        onAttributeCreated={onAttributeCreated}
      />
      <MasterDataFormModal
        kind={activeKind}
        brands={brands}
        units={units}
        existingAttributes={attributes}
        item={editingItem}
        isOpen={modalOpen}
        onClose={onCloseFormModal}
        onSaved={onReload}
      />
    </>
  );
}
