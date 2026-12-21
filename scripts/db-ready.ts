import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ServerConfig } from '../packages/server-config/src/index.ts';

export interface DbReadinessResult {
  targetSummary: string;
  usedDirectUrl: boolean;
  isPooledTarget: boolean;
  appliedMigrations: number;
  totalMigrations: number;
  pendingMigrations: number;
  warnings: string[];
}

export function isPooledDatabaseUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();
    return (
      host.includes('pooled') ||
      host.includes('pooler') ||
      url.searchParams.get('pgbouncer') === 'true'
    );
  } catch {
    return false;
  }
}

export function formatDbTargetSummary(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    const port = url.port || '5432';
    const db = url.pathname.replace(/^\//, '') || 'postgres';
    return `${url.hostname}:${port}/${db}`;
  } catch {
    return 'invalid-database-url';
  }
}

function resolveSslOption(
  targetUrl: string,
  config: ServerConfig,
): 'require' | boolean | undefined {
  if (config.dbSsl === 'require' || config.nodeEnv === 'production') return 'require';
  if (config.dbSsl === 'disable') return false;
  if (targetUrl.includes('sslmode=require') || targetUrl.includes('prisma.io')) return 'require';
  return undefined;
}

function loadEnvIfExists(root: string): void {
  const envFile = resolve(root, '.env');
  if (existsSync(envFile) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envFile);
  }
}

function readLocalMigrationCount(root: string): number {
  const journalPath = resolve(root, 'packages/persistence/drizzle/meta/_journal.json');
  const raw = JSON.parse(readFileSync(journalPath, 'utf8')) as { entries?: unknown[] };
  return Array.isArray(raw.entries) ? raw.entries.length : 0;
}

interface SqlClient {
  <T = unknown[]>(strings: TemplateStringsArray, ...values: unknown[]): Promise<T>;
  end: (options?: { timeout?: number }) => Promise<void>;
}

async function queryAppliedMigrations(sql: SqlClient): Promise<number> {
  try {
    const rows = await sql<{ count: number }[]>`
      select count(*)::int as count from drizzle.__drizzle_migrations
    `;
    return rows[0]?.count ?? 0;
  } catch (error) {
    const pgCode =
      typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
    if (pgCode === '42P01' || pgCode === '3F000') {
      return 0;
    }
    throw error;
  }
}

export async function checkDatabaseReadiness(
  root: string,
  options: { forMigrate?: boolean } = {},
): Promise<DbReadinessResult> {
  loadEnvIfExists(root);
  const serverConfigPath = resolve(root, 'packages/server-config/dist/index.js');
  const { parseServerConfig } = (await import(serverConfigPath)) as {
    parseServerConfig: (env: Record<string, string | undefined>) => ServerConfig;
  };
  const config = parseServerConfig(process.env);
  const usedDirectUrl = Boolean(options.forMigrate && config.databaseDirectUrl);
  const targetUrl =
    usedDirectUrl && config.databaseDirectUrl ? config.databaseDirectUrl : config.databaseUrl;
  const isPooledTarget = isPooledDatabaseUrl(targetUrl);
  const warnings: string[] = [];

  if (options.forMigrate && !config.databaseDirectUrl && isPooledTarget) {
    warnings.push(
      'DATABASE_DIRECT_URL is not configured; using pooled DATABASE_URL for migrations may intermittently fail on connection poolers.',
    );
  }

  const req = createRequire(import.meta.url);
  const postgresPath = req.resolve('postgres', {
    paths: [resolve(root, 'packages/persistence')],
  });
  const { default: postgres } = (await import(postgresPath)) as {
    default: (
      url: string,
      options: {
        connect_timeout: number;
        idle_timeout: number;
        max: number;
        ssl: 'require' | boolean | undefined;
      },
    ) => SqlClient;
  };

  const sql = postgres(targetUrl, {
    connect_timeout: 10,
    idle_timeout: 5,
    max: 1,
    ssl: resolveSslOption(targetUrl, config),
  });

  try {
    await sql`select 1`;
    const appliedMigrations = await queryAppliedMigrations(sql);
    const totalMigrations = readLocalMigrationCount(root);
    return {
      targetSummary: formatDbTargetSummary(targetUrl),
      usedDirectUrl,
      isPooledTarget,
      appliedMigrations,
      totalMigrations,
      pendingMigrations: Math.max(0, totalMigrations - appliedMigrations),
      warnings,
    };
  } finally {
    await sql.end({ timeout: 3 });
  }
}

const scriptPath = process.argv[1] === undefined ? '' : resolve(process.argv[1]);
if (scriptPath === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const forMigrate = process.argv.includes('--for-migrate');
  try {
    const result = await checkDatabaseReadiness(root, { forMigrate });
    for (const warning of result.warnings) {
      console.warn(`[db:ready] Warning: ${warning}`);
    }
    console.info(
      `[db:ready] Connected to ${result.targetSummary} (${result.appliedMigrations}/${result.totalMigrations} migrations applied, ${result.pendingMigrations} pending).`,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[db:ready] Database readiness check failed: ${message}`);
    process.exit(1);
  }
}
