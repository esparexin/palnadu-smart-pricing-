'use client';

import React from 'react';
import { StorefrontProvider } from '@palnadu/storefront-features/provider';
import { apiClient } from '../lib/api-client';

export default function Providers({ children }: { children: React.ReactNode }) {
  return <StorefrontProvider client={apiClient.storefront}>{children}</StorefrontProvider>;
}
