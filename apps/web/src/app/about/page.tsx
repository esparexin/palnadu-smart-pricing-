import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuoteAboutPage } from '@palnadu/ui/smartquote-info-pages';
import { platformMetadata } from '@palnadu/storefront-features/seo/platform';

export function generateMetadata() {
  return platformMetadata(
    '/about',
    'About Us',
    'Learn about SmartQuote — Powered by Palnadu.dev and our mission to streamline commercial quotations.',
  );
}

export default function AboutPage() {
  return (
    <SmartQuotePageShell>
      <SmartQuoteAboutPage />
    </SmartQuotePageShell>
  );
}
