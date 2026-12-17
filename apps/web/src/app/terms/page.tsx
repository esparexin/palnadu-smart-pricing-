import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuoteTermsPage } from '@palnadu/ui/smartquote-info-pages';
import { platformMetadata } from '@palnadu/storefront-features/seo/platform';

export function generateMetadata() {
  return platformMetadata(
    '/terms',
    'Terms and Conditions',
    'Terms and conditions for SmartQuote — Powered by Palnadu.dev.',
  );
}

export default function TermsPage() {
  return (
    <SmartQuotePageShell currentPath="/terms">
      <SmartQuoteTermsPage />
    </SmartQuotePageShell>
  );
}
