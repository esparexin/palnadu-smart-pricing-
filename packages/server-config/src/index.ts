import { z } from 'zod';
import { emailServerEnvSchema, resolveEmailConfig, type EmailConfig } from './email.js';

export type { EmailConfig } from './email.js';

function resolvePublicAppUrl(raw: string | undefined, nodeEnv: string): string {
  const candidate = raw && raw.length > 0 ? raw : 'http://127.0.0.1:3000';
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`Invalid server configuration: PUBLIC_APP_URL: invalid URL "${candidate}"`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Invalid server configuration: PUBLIC_APP_URL: must use http or https');
  }
  if (nodeEnv === 'production' && raw && parsed.protocol !== 'https:') {
    throw new Error('Invalid server configuration: PUBLIC_APP_URL: must use https in production');
  }
  return candidate.replace(/\/+$/, '');
}

export const DEV_SESSION_SECRET =
  'palnadu-development-only-session-secret-not-for-production-use-min-32-chars';
export const TEST_SESSION_SECRET =
  'palnadu-test-only-session-secret-not-for-production-use-min-32-chars';

const optionalBool = (defaultValue: boolean) =>
  z.preprocess((val) => {
    if (val === undefined || val === null || val === '') return defaultValue;
    if (typeof val === 'boolean') return val;
    if (typeof val === 'string') {
      const normalized = val.trim().toLowerCase();
      if (normalized === 'true' || normalized === '1') return true;
      if (normalized === 'false' || normalized === '0') return false;
    }
    return val;
  }, z.boolean());

const serverConfigSchema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .refine((value) => ['postgres:', 'postgresql:'].includes(new URL(value).protocol), {
      message: 'Must use a PostgreSQL connection URL',
    }),
  DATABASE_DIRECT_URL: z
    .string()
    .url()
    .refine((value) => ['postgres:', 'postgresql:'].includes(new URL(value).protocol), {
      message: 'Must use a PostgreSQL connection URL',
    })
    .optional(),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(20).default(5),
  DB_SSL: z.enum(['require', 'prefer', 'disable', 'allow']).optional(),
  HOST: z.string().trim().min(1).default('127.0.0.1'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3001),
  SESSION_SECRET: z.string().trim().optional(),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(12),
  AUTH_MAX_FAILED_ATTEMPTS: z.coerce.number().int().min(3).max(50).default(5),
  AUTH_LOCKOUT_SECONDS: z.coerce.number().int().min(10).max(3600).default(900),
  AUTH_PROGRESSIVE_DELAY_MS: z.coerce.number().int().min(0).max(5000).default(150),
  AUTH_IP_RATE_LIMIT_MAX: z.coerce.number().int().min(5).max(200).default(20),
  GUEST_SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  PUBLIC_APP_URL: z.string().trim().optional(),
  ALLOWED_ORIGINS: z.string().trim().optional(),
  ENCRYPTION_KEY: z.string().trim().optional(),
  STOREFRONT_REVALIDATE_URL: z.string().trim().url().optional(),
  REVALIDATE_SECRET: z.string().trim().optional(),
  WHATSAPP_AUTO_DISPATCH_ENABLED: optionalBool(false),
  STORAGE_DRIVER: z.enum(['memory', 'disk', 'cloudinary']).default('memory'),
  CLOUDINARY_CLOUD_NAME: z.string().trim().optional(),
  CLOUDINARY_API_KEY: z.string().trim().optional(),
  CLOUDINARY_API_SECRET: z.string().trim().optional(),
  ...emailServerEnvSchema,
});

export interface ServerConfig {
  databaseUrl: string;
  databaseDirectUrl?: string;
  databasePoolMax: number;
  dbSsl?: 'require' | 'prefer' | 'disable' | 'allow';
  host: string;
  logLevel: 'fatal' | 'error' | 'warn' | 'info' | 'debug' | 'trace' | 'silent';
  nodeEnv: 'development' | 'test' | 'production';
  port: number;
  sessionSecret: string;
  sessionTtlHours: number;
  authMaxFailedAttempts: number;
  authLockoutSeconds: number;
  authProgressiveDelayMs: number;
  authIpRateLimitMax: number;
  guestSessionTtlDays: number;
  publicAppUrl: string;
  hasExplicitPublicAppUrl?: true;
  allowedOrigins: string[];
  encryptionKey?: string;
  storefrontRevalidateUrl?: string;
  revalidateSecret?: string;
  whatsappAutoDispatchEnabled: boolean;
  storageDriver: 'memory' | 'disk' | 'cloudinary';
  cloudinary?: {
    cloudName: string;
    apiKey: string;
    apiSecret: string;
  };
  email: EmailConfig;
}

export function parseAllowedOrigins(raw: string | undefined, nodeEnv: string): string[] {
  if (!raw || raw.trim().length === 0) return [];
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter((o) => o.length > 0)
    .map((originStr) => {
      if (originStr === '*') {
        if (nodeEnv === 'production') {
          throw new Error(
            'Invalid server configuration: ALLOWED_ORIGINS cannot contain wildcard in production',
          );
        }
        return '*';
      }
      let url: URL;
      try {
        url = new URL(originStr);
      } catch {
        throw new Error(
          `Invalid server configuration: ALLOWED_ORIGINS: invalid origin "${originStr}"`,
        );
      }
      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error(
          `Invalid server configuration: ALLOWED_ORIGINS: origin "${originStr}" must use http or https`,
        );
      }
      if (nodeEnv === 'production' && url.protocol !== 'https:') {
        throw new Error(
          `Invalid server configuration: ALLOWED_ORIGINS: origin "${originStr}" must use https in production`,
        );
      }
      return url.origin.toLowerCase();
    });
}

function resolveSessionSecret(nodeEnv: string, effectiveSecret?: string): string {
  if (nodeEnv === 'production') {
    if (!effectiveSecret) {
      throw new Error(
        'Invalid server configuration: SESSION_SECRET: SESSION_SECRET is required in production',
      );
    }
    if (effectiveSecret.length < 32) {
      throw new Error(
        'Invalid server configuration: SESSION_SECRET: SESSION_SECRET must be at least 32 characters in production',
      );
    }
    if (effectiveSecret === DEV_SESSION_SECRET || effectiveSecret === TEST_SESSION_SECRET) {
      throw new Error(
        'Invalid server configuration: SESSION_SECRET: SESSION_SECRET cannot use development or test defaults in production',
      );
    }
    return effectiveSecret;
  }
  if (effectiveSecret) {
    if (effectiveSecret.length < 32) {
      throw new Error(
        'Invalid server configuration: SESSION_SECRET: SESSION_SECRET must be at least 32 characters if specified',
      );
    }
    return effectiveSecret;
  }
  return nodeEnv === 'test' ? TEST_SESSION_SECRET : DEV_SESSION_SECRET;
}

function resolveCloudinaryConfig(
  driver: 'memory' | 'disk' | 'cloudinary',
  name?: string,
  key?: string,
  secret?: string,
): ServerConfig['cloudinary'] {
  if (driver !== 'cloudinary') return undefined;
  if (!name || !key || !secret) {
    throw new Error(
      'Invalid server configuration: STORAGE_DRIVER is cloudinary but CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET is missing',
    );
  }
  return { cloudName: name, apiKey: key, apiSecret: secret };
}

export function parseServerConfig(environment: Record<string, string | undefined>): ServerConfig {
  const parsed = serverConfigSchema.safeParse(environment);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue) => {
      const field = issue.path.length > 0 ? issue.path.join('.') : 'configuration';
      return `${field}: ${issue.message}`;
    });
    throw new Error(`Invalid server configuration: ${issues.join('; ')}`);
  }

  const d = parsed.data;
  const effectiveSecret =
    d.SESSION_SECRET && d.SESSION_SECRET.length > 0 ? d.SESSION_SECRET : undefined;
  return {
    databaseUrl: d.DATABASE_URL,
    databaseDirectUrl: d.DATABASE_DIRECT_URL,
    databasePoolMax: d.DB_POOL_MAX,
    dbSsl: d.DB_SSL,
    host: d.HOST,
    logLevel: d.LOG_LEVEL,
    nodeEnv: d.NODE_ENV,
    port: d.PORT,
    sessionSecret: resolveSessionSecret(d.NODE_ENV, effectiveSecret),
    sessionTtlHours: d.SESSION_TTL_HOURS,
    authMaxFailedAttempts: d.AUTH_MAX_FAILED_ATTEMPTS,
    authLockoutSeconds: d.AUTH_LOCKOUT_SECONDS,
    authProgressiveDelayMs: d.AUTH_PROGRESSIVE_DELAY_MS,
    authIpRateLimitMax: d.AUTH_IP_RATE_LIMIT_MAX,
    guestSessionTtlDays: d.GUEST_SESSION_TTL_DAYS,
    publicAppUrl: resolvePublicAppUrl(d.PUBLIC_APP_URL, d.NODE_ENV),
    ...(d.PUBLIC_APP_URL && d.PUBLIC_APP_URL.length > 0
      ? { hasExplicitPublicAppUrl: true as const }
      : {}),
    allowedOrigins: parseAllowedOrigins(d.ALLOWED_ORIGINS, d.NODE_ENV),
    ...(d.ENCRYPTION_KEY ? { encryptionKey: d.ENCRYPTION_KEY } : {}),
    ...(d.STOREFRONT_REVALIDATE_URL
      ? { storefrontRevalidateUrl: d.STOREFRONT_REVALIDATE_URL }
      : {}),
    ...(d.REVALIDATE_SECRET ? { revalidateSecret: d.REVALIDATE_SECRET } : {}),
    whatsappAutoDispatchEnabled: d.WHATSAPP_AUTO_DISPATCH_ENABLED,
    storageDriver: d.STORAGE_DRIVER,
    cloudinary: resolveCloudinaryConfig(
      d.STORAGE_DRIVER,
      d.CLOUDINARY_CLOUD_NAME,
      d.CLOUDINARY_API_KEY,
      d.CLOUDINARY_API_SECRET,
    ),
    email: resolveEmailConfig(d),
  };
}
