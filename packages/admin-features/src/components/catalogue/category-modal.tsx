'use client';
import React from 'react';
import {
  CategoryModal as SharedModal,
  type CategoryModalProps as SharedProps,
} from '@palnadu/ui/category-modal';
import { apiClient } from '@palnadu/api-client';
export type CategoryModalProps = Omit<SharedProps, 'save'>;
export function CategoryModal(props: CategoryModalProps) {
  if (!props.isOpen) return null;
  return (
    <SharedModal
      {...props}
      key={`${props.category?.id ?? 'new'}-${props.defaultParentId ?? ''}`}
      save={(data) =>
        props.category
          ? apiClient.catalogue.updateCategory(props.category.id, data)
          : apiClient.catalogue.createCategory(data)
      }
    />
  );
}
