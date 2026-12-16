import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { SmartQuoteContactPage } from '@palnadu/ui/smartquote-info-pages';
import { platformMetadata } from '@palnadu/storefront-features/seo/platform';

export function generateMetadata() {
  return platformMetadata(
    '/contact',
    'Contact Us',
    'Contact SmartQuote — Powered by Palnadu.dev for shop onboarding, support, and sales enquiries.',
  );
}

export default function ContactPage() {
  return (
    <SmartQuotePageShell>
      <SmartQuoteContactPage />
    </SmartQuotePageShell>
  );
}
