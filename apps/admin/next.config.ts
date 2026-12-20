import type { NextConfig } from 'next';
import { ADMIN_AND_AUTH_HEADER_RULES, createSmartQuoteNextConfig } from '@palnadu/ui/next-config';

const nextConfig: (phase: string) => NextConfig = createSmartQuoteNextConfig({
  transpilePackages: ['@palnadu/ui', '@palnadu/admin-features', '@palnadu/api-client'],
  headerRules: ADMIN_AND_AUTH_HEADER_RULES,
});

export default nextConfig;
