'use client';

import React from 'react';
import { HttpErrorPage } from '@palnadu/ui/http-error-page';

export default function AdminSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <HttpErrorPage
      error={error}
      variant="admin"
      title="Admin Operational Error"
      message="An unexpected error occurred while processing this administrative request."
      homeHref="/admin"
      homeLabel="Return to Dashboard"
      loginHref="/login"
      onRetry={reset}
      embedded
    />
  );
}
