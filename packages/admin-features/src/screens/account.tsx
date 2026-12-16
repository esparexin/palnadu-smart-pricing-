'use client';

import React from 'react';
import { useAuth } from '../context/auth-context';
import { ChangePasswordCard } from '../components/admin/change-password-card';
import { ProfileDetailsCard } from '../components/admin/profile-details-card';

export default function AdminAccountScreen() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="font-bold text-2xl text-slate-900 tracking-tight">Account &amp; Security</h1>
        <p className="mt-1 text-slate-500 text-sm">
          Signed in as <span className="font-medium text-slate-700">{user?.email}</span>
        </p>
      </div>
      <ProfileDetailsCard />
      <ChangePasswordCard />
    </div>
  );
}
