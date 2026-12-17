import type { Metadata } from 'next';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';

export const metadata: Metadata = {
  title: `My Quotations & Guest Profile | ${SMARTQUOTE_BRAND.fullTitle}`,
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export { default } from '@palnadu/storefront-features/screens/quotations';
