'use client';

import React from 'react';
import { HttpErrorPage } from '@palnadu/ui/http-error-page';
import { useShop } from '../context/shop-context';

export default function ErrorScreen({
  error,
  reset,
  message,
}: {
  error?: unknown;
  reset: () => void;
  message?: string;
}) {
  const { href } = useShop();
  return (
    <HttpErrorPage
      error={error}
      variant="storefront"
      message={message}
      homeHref={href('/')}
      homeLabel="Return to Catalogue"
      loginHref="/login"
      onRetry={reset}
    />
  );
}
