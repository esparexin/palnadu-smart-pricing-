import React from 'react';
import { PlatformAboutPage, platformMetadata } from '@palnadu/storefront-features/seo/platform';

export function generateMetadata() {
  return platformMetadata(
    '/about',
    'About Us',
    'Learn about SmartQuote — Powered by Palnadu.dev, how it works, and how each shop runs private digital quotations.',
  );
}

export default function AboutPage() {
  return <PlatformAboutPage />;
}
