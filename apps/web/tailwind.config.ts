import type { Config } from 'tailwindcss';
import { smartQuoteTailwindPreset } from '@palnadu/ui/tailwind-preset';

const config: Config = {
  presets: [smartQuoteTailwindPreset],
  content: [
    '../../packages/storefront-features/src/**/*.tsx',
    '../../packages/admin-features/src/**/*.tsx',
    '../../packages/ui/src/**/*.{ts,tsx}',
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
};

export default config;
