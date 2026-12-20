import eslint from '@eslint/js';
import next from '@next/eslint-plugin-next';
import prettier from 'eslint-config-prettier';
import { join } from 'node:path';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/coverage/**',
      '**/dist/**',
      '**/node_modules/**',
      '**/.next/**',
      '**/.next-dev/**',
      '**/.next-verify/**',
      '**/.palnadu-dev/**',
      '**/next-env.d.ts',
    ],
  },
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  // Next.js checks the config file itself for plugin registration during builds.
  { plugins: { '@next/next': next } },
  ...['admin', 'storefront', 'web'].map((app) => ({
    files: [`apps/${app}/**/*.{js,jsx,mjs,ts,tsx}`],
    settings: { next: { rootDir: join(import.meta.dirname, 'apps', app) } },
    rules: next.configs.recommended.rules,
  })),
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-empty': ['error', { allowEmptyCatch: false }],
      'no-unreachable': 'error',
      eqeqeq: ['error', 'always'],
      complexity: ['warn', 15],
      'max-depth': ['warn', 4],
    },
  },
  prettier,
);
