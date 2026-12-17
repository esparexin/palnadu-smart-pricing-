import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { parseHttpErrorStatus } from '@palnadu/ui/http-error-catalog';
import { HttpErrorPage } from '@palnadu/ui/http-error-page';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Admin Error | SmartQuote',
};

export default async function AdminStatusErrorPage({
  params,
}: {
  params: Promise<{ status: string }>;
}) {
  const { status } = await params;
  const parsed = parseHttpErrorStatus(status);
  if (!parsed) notFound();

  return (
    <HttpErrorPage
      status={parsed}
      variant="admin"
      homeHref="/admin"
      homeLabel="Return to Dashboard"
      loginHref="/login"
    />
  );
}
