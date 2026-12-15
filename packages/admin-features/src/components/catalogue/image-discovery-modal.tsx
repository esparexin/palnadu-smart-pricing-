'use client';
import React from 'react';
import {
  ImageDiscoveryModal as SharedModal,
  type ImageDiscoveryModalProps as SharedProps,
} from '@palnadu/ui/image-discovery-modal';
import { apiClient } from '@palnadu/api-client';
export type ImageDiscoveryModalProps = Omit<SharedProps, 'media'>;
export function ImageDiscoveryModal(props: ImageDiscoveryModalProps) {
  return <SharedModal {...props} media={apiClient.media} />;
}
