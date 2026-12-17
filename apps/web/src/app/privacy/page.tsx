import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuotePrivacyPage } from '@palnadu/ui/smartquote-info-pages';
import { platformMetadata } from '@palnadu/storefront-features/seo/platform';

export function generateMetadata() {
  return platformMetadata(
    '/privacy',
    'Privacy Policy',
    'Privacy policy for SmartQuote — Powered by Palnadu.dev.',
  );
}

export default function PrivacyPage() {
  return (
    <SmartQuotePageShell currentPath="/privacy">
      <SmartQuotePrivacyPage />
    </SmartQuotePageShell>
  );
}
