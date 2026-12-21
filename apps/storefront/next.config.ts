import type { NextConfig } from 'next';
import { createSmartQuoteNextConfig, PRIVATE_RESPONSE_HEADERS } from '@palnadu/ui/next-config';

const nextConfig: (phase: string) => NextConfig = createSmartQuoteNextConfig({
  includeImageOptimization: true,
  transpilePackages: ['@palnadu/storefront-features', '@palnadu/ui', '@palnadu/api-client'],
  headerRules: [
    { source: '/quotations/:path*', headers: PRIVATE_RESPONSE_HEADERS },
    { source: '/basket/:path*', headers: PRIVATE_RESPONSE_HEADERS },
    { source: '/s/:shopSlug/quotations/:path*', headers: PRIVATE_RESPONSE_HEADERS },
    { source: '/s/:shopSlug/basket/:path*', headers: PRIVATE_RESPONSE_HEADERS },
  ],
});

export default nextConfig;
