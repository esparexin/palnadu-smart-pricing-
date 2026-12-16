import React from 'react';
import { TableSkeleton } from '@palnadu/ui/skeleton';

export default function AdminLoading() {
  return (
    <div className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">
      <TableSkeleton label="Loading administrative workspace..." />
    </div>
  );
}
