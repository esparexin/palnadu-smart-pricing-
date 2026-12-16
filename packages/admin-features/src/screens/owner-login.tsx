'use client';

import React from 'react';
import { AuthProvider } from '../context/auth-context';
import { PortalLoginScreen } from './login';

export default function OwnerLoginPage() {
  return (
    <AuthProvider>
      <PortalLoginScreen />
    </AuthProvider>
  );
}
