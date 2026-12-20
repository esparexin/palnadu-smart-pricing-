import fs from 'node:fs';
import path from 'node:path';

export interface NextHeaderRule {
  source: string;
  headers: Array<{ key: string; value: string }>;
}

export interface NextConfigOptions {
  transpilePackages: string[];
  headerRules: NextHeaderRule[];
  includeImageOptimization?: boolean;
}

const PHASE_DEVELOPMENT_SERVER = 'phase-development-server';

export function resolveNextDistDir(phase?: string): string {
  const explicit = process.env.NEXT_DIST_DIR?.trim();
  if (explicit) {
    return explicit;
  }
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return '.next-dev';
  }
  return '.next';
}

function ensureIsolatedTsConfig(distDir: string): string {
  const distPath = path.resolve(process.cwd(), distDir);
  const tsConfigPath = path.join(distPath, 'tsconfig.json');
  const desired = JSON.stringify(
    {
      extends: '../tsconfig.json',
      compilerOptions: {
        paths: {
          '@/*': ['../src/*'],
        },
      },
      include: [
        '../next-env.d.ts',
        '../src/**/*.ts',
        '../src/**/*.tsx',
        `${distDir}/types/**/*.ts`,
        './types/**/*.ts',
      ],
      exclude: ['../node_modules'],
    },
    null,
    2,
  );
  fs.mkdirSync(distPath, { recursive: true });
  if (!fs.existsSync(tsConfigPath) || fs.readFileSync(tsConfigPath, 'utf8') !== desired) {
    fs.writeFileSync(tsConfigPath, desired);
  }
  return `${distDir}/tsconfig.json`;
}

export const PRIVATE_RESPONSE_HEADERS: Array<{ key: string; value: string }> = [
  { key: 'Cache-Control', value: 'private, no-store' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  { key: 'Referrer-Policy', value: 'no-referrer' },
];

export const ADMIN_AND_AUTH_HEADER_RULES: NextHeaderRule[] = [
  { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
  { source: '/login', headers: PRIVATE_RESPONSE_HEADERS },
  { source: '/register', headers: PRIVATE_RESPONSE_HEADERS },
  { source: '/forgot-password', headers: PRIVATE_RESPONSE_HEADERS },
  { source: '/reset-password', headers: PRIVATE_RESPONSE_HEADERS },
  { source: '/verify-email', headers: PRIVATE_RESPONSE_HEADERS },
];

export const SHARED_NEXT_IMAGE_CONFIG = {
  formats: ['image/webp'] as Array<'image/webp'>,
  qualities: [70, 75],
  imageSizes: [64, 128, 320, 480],
  deviceSizes: [640, 750, 1080, 1200, 1920],
  minimumCacheTTL: 2_678_400,
};

function resolveRootEnvConfig(): string | undefined {
  try {
    const rootEnvPath = path.resolve(process.cwd(), '../../.env');
    if (fs.existsSync(rootEnvPath)) {
      const content = fs.readFileSync(rootEnvPath, 'utf8');
      const match = content.match(/^(?:API_INTERNAL_URL|NEXT_PUBLIC_API_URL)\s*=\s*(.+)$/m);
      if (match && match[1]) {
        return match[1].trim().replace(/^["']|["']$/g, '');
      }
    }
  } catch {
    // Ignore root env resolution errors during build-time config evaluation
  }
  return undefined;
}

function isProductionBuild(): boolean {
  if (process.env.NODE_ENV !== 'production') {
    return false;
  }
  if (process.env.APP_ENV === 'production' || process.env.VERCEL_ENV === 'production') {
    return true;
  }
  return !fs.existsSync(path.resolve(process.cwd(), '../../.git'));
}

export function resolveApiUrl(): string {
  const configured =
    process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || resolveRootEnvConfig();

  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/$/, '');
  }

  const isCi = Boolean(process.env.CI);
  const isDev = process.env.NODE_ENV === 'development' || process.env.APP_ENV === 'development';
  if (isCi || isDev) {
    return 'http://127.0.0.1:3001';
  }

  if (isProductionBuild()) {
    throw new Error(
      'Production build requires an explicitly configured API_INTERNAL_URL or NEXT_PUBLIC_API_URL environment variable.',
    );
  }

  return 'http://127.0.0.1:3001';
}

export function createSmartQuoteNextConfig({
  transpilePackages,
  headerRules,
  includeImageOptimization = false,
}: NextConfigOptions) {
  return (phase: string) => {
    const distDir = resolveNextDistDir(phase);
    const isolatedTsConfig = distDir !== '.next' ? ensureIsolatedTsConfig(distDir) : undefined;
    return {
      ...(distDir !== '.next' ? { distDir } : {}),
      ...(isolatedTsConfig ? { typescript: { tsconfigPath: isolatedTsConfig } } : {}),
      reactStrictMode: true,
      ...(includeImageOptimization ? { images: SHARED_NEXT_IMAGE_CONFIG } : {}),
      transpilePackages,
      async headers() {
        return headerRules;
      },
      async rewrites() {
        const apiUrl = resolveApiUrl();
        return [
          {
            source: '/api/v1/:path*',
            destination: `${apiUrl}/api/v1/:path*`,
          },
        ];
      },
    };
  };
}
