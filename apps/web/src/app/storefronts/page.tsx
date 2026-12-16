import {
  StorefrontsDirectoryPage,
  platformMetadata,
} from '@palnadu/storefront-features/seo/platform';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return platformMetadata(
    '/storefronts',
    'Live Storefronts',
    'Explore active business storefronts powered by SmartQuote — Powered by Palnadu.dev.',
  );
}

export default StorefrontsDirectoryPage;
