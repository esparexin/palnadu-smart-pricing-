import React from 'react';
import { platformMetadata, PlatformSupportPage } from '@palnadu/storefront-features/seo/platform';

export function generateMetadata() {
  return platformMetadata(
    '/support',
    'Support & FAQs',
    'Getting started instructions and frequently asked questions for SmartQuote — Powered by Palnadu.dev.',
  );
}

export default function SupportPage() {
  return <PlatformSupportPage />;
}
