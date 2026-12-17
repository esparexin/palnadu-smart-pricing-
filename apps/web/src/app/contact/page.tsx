import React from 'react';
import { PlatformContactPage, platformMetadata } from '@palnadu/storefront-features/seo/platform';

export function generateMetadata() {
  return platformMetadata(
    '/contact',
    'Contact Us',
    'Contact SmartQuote — Powered by Palnadu.dev for shop onboarding, support, and sales enquiries.',
  );
}

export default function ContactPage() {
  return <PlatformContactPage />;
}
