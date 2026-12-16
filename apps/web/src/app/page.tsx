import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { PlatformHomePage, platformMetadata } from '@palnadu/storefront-features/seo/platform';

export function generateMetadata() {
  return platformMetadata('/', SMARTQUOTE_BRAND.tagline, SMARTQUOTE_BRAND.description);
}

export default function WebHomePage() {
  return <PlatformHomePage />;
}
