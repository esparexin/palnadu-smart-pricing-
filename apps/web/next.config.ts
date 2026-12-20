import type { NextConfig } from 'next';
import {
  ADMIN_AND_AUTH_HEADER_RULES,
  createSmartQuoteNextConfig,
  PRIVATE_RESPONSE_HEADERS,
} from '@palnadu/ui/next-config';

const nextConfig: (phase: string) => NextConfig = createSmartQuoteNextConfig({
  includeImageOptimization: true,
  transpilePackages: [
    '@palnadu/storefront-features',
    '@palnadu/ui',
    '@palnadu/admin-features',
    '@palnadu/api-client',
  ],
  headerRules: [
    { source: '/s/:shopSlug/quotations/:path*', headers: PRIVATE_RESPONSE_HEADERS },
    { source: '/s/:shopSlug/basket/:path*', headers: PRIVATE_RESPONSE_HEADERS },
    ...ADMIN_AND_AUTH_HEADER_RULES,
  ],
});

export default nextConfig;
