'use client';

import React from 'react';
import {
  CategoryModal as SharedModal,
  type CategoryModalProps as SharedProps,
  type CategorySavePayload,
} from '@palnadu/ui/category-modal';
import { apiClient } from '@palnadu/api-client';

export type CategoryModalProps = Omit<SharedProps, 'save' | 'uploadImage'> & {
  isSuperAdmin?: boolean;
};

export function CategoryModal({ isSuperAdmin = false, ...props }: CategoryModalProps) {
  if (!props.isOpen) return null;

  const handleSave = (data: CategorySavePayload) => {
    if (props.category) {
      if (isSuperAdmin && props.category.scope === 'global') {
        return apiClient.masterData.updateGlobalCategory(props.category.id, data);
      }
      return apiClient.catalogue.updateCategory(props.category.id, data);
    }
    if (isSuperAdmin && props.globalMode) {
      return apiClient.masterData.createGlobalCategory(data);
    }
    return apiClient.catalogue.createCategory(data);
  };

  return (
    <SharedModal
      {...props}
      key={`${props.category?.id ?? 'new'}-${props.defaultParentId ?? ''}-${props.globalMode ? 'global' : 'shop'}`}
      uploadImage={(file) => apiClient.media.uploadMedia(file).then((r) => r.url)}
      save={handleSave}
    />
  );
}
