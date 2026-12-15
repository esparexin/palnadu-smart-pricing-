'use client';
import React from 'react';
import {
  BrandModal as SharedModal,
  type BrandModalProps as SharedProps,
} from '@palnadu/ui/brand-modal';
import { apiClient } from '@palnadu/api-client';
export type BrandModalProps = Omit<SharedProps, 'save'>;
export function BrandModal(props: BrandModalProps) {
  if (!props.isOpen) return null;
  return (
    <SharedModal
      {...props}
      key={props.brand?.id ?? 'new'}
      save={(data) =>
        props.brand
          ? apiClient.catalogue.updateBrand(props.brand.id, data)
          : apiClient.catalogue.createBrand(data)
      }
    />
  );
}
