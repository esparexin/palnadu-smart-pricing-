import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { parseHttpErrorStatus } from '@palnadu/ui/http-error-catalog';
import { HttpErrorPage } from '@palnadu/ui/http-error-page';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: 'Request Error | SmartQuote',
};

export default async function StatusErrorPage({ params }: { params: Promise<{ status: string }> }) {
  const { status } = await params;
  const parsed = parseHttpErrorStatus(status);
  if (!parsed) notFound();

  return <HttpErrorPage status={parsed} variant="storefront" homeHref="/" loginHref="/login" />;
}
