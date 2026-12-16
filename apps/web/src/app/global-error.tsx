'use client';

import React from 'react';
import './globals.css';
import { HttpErrorPage } from '@palnadu/ui/http-error-page';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <HttpErrorPage error={error} variant="storefront" homeHref="/" onRetry={reset} />
      </body>
    </html>
  );
}
