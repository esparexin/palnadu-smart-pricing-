import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Profile',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export { default } from '@palnadu/storefront-features/screens/profile';
