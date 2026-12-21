import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DatabaseMigrationReport } from '../packages/persistence/src/migration-state.ts';
import type { ServerConfig } from '../packages/server-config/src/index.ts';

export { formatDbTargetSummary, isPooledDatabaseUrl } from '../packages/persistence/src/db-url.ts';

export interface DbReadinessResult {
  targetSummary: string;
  usedDirectUrl: boolean;
  isPooledTarget: boolean;
  appliedMigrations: number;
  totalMigrations: number;
  pendingMigrations: number;
  report: DatabaseMigrationReport;
  warnings: string[];
}

export function loadEnvIfExists(root: string): void {
  const envFile = resolve(root, '.env');
  if (existsSync(envFile) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envFile);
  }
}

export async function checkDatabaseReadiness(
  root: string,
  options: { forMigrate?: boolean } = {},
): Promise<DbReadinessResult> {
  loadEnvIfExists(root);
  const { parseServerConfig } = (await import(
    resolve(root, 'packages/server-config/dist/index.js')
  )) as {
    parseServerConfig: (env: Record<string, string | undefined>) => ServerConfig;
  };
  const persistence = (await import(resolve(root, 'packages/persistence/dist/index.js'))) as {
    formatDbTargetSummary: (rawUrl: string) => string;
    isPooledDatabaseUrl: (rawUrl: string) => boolean;
    resolveDbSslOption: (
      targetUrl: string,
      config: Pick<ServerConfig, 'dbSsl' | 'nodeEnv'>,
    ) => 'require' | boolean | undefined;
    inspectDatabaseCompatibility: (
      sql: unknown,
      opts?: { skipSchemaCheck?: boolean },
    ) => Promise<DatabaseMigrationReport>;
  };

  const config = parseServerConfig(process.env);
  const usedDirectUrl = Boolean(options.forMigrate && config.databaseDirectUrl);
  const targetUrl =
    usedDirectUrl && config.databaseDirectUrl ? config.databaseDirectUrl : config.databaseUrl;
  const isPooledTarget = persistence.isPooledDatabaseUrl(targetUrl);
  const warnings: string[] = [];

  if (options.forMigrate && config.nodeEnv === 'production' && !config.databaseDirectUrl) {
    throw new Error('DATABASE_DIRECT_URL is required in production when running migrations.');
  }
  if (options.forMigrate && isPooledTarget) {
    throw new Error(
      'Migration preflight rejected a pooled connection target. Configure a direct DATABASE_DIRECT_URL.',
    );
  }
  if (!config.databaseDirectUrl && isPooledTarget) {
    warnings.push(
      'DATABASE_DIRECT_URL is not configured; using pooled DATABASE_URL (read-only check only).',
    );
  }

  const req = createRequire(import.meta.url);
  const postgresPath = req.resolve('postgres', {
    paths: [resolve(root, 'packages/persistence')],
  });
  const { default: postgres } = (await import(postgresPath)) as {
    default: (
      url: string,
      opts: {
        connect_timeout: number;
        idle_timeout: number;
        max: number;
        ssl: 'require' | boolean | undefined;
      },
    ) => { end: (o?: { timeout?: number }) => Promise<void> };
  };

  const sql = postgres(targetUrl, {
    connect_timeout: 10,
    idle_timeout: 5,
    max: 1,
    ssl: persistence.resolveDbSslOption(targetUrl, config),
  });

  try {
    const report = await persistence.inspectDatabaseCompatibility(sql, {
      skipSchemaCheck: Boolean(options.forMigrate),
    });
    if (report.status === 'corrupted') {
      throw new Error(
        `Database migration journal/schema integrity failure: ${[
          ...report.hashMismatches.map((m) => `hash mismatch(${m.tag})`),
          ...report.orderViolations,
          ...report.missingTables.map((t) => `missing table(${t})`),
          ...report.missingColumns.map((c) => `missing column(${c})`),
        ].join('; ')}`,
      );
    }
    return {
      targetSummary: persistence.formatDbTargetSummary(targetUrl),
      usedDirectUrl,
      isPooledTarget,
      appliedMigrations: report.appliedCount,
      totalMigrations: report.expectedCount,
      pendingMigrations: report.pendingTags.length,
      report,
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
      `[db:ready] ${result.targetSummary} status=${result.report.status} (${result.appliedMigrations}/${result.totalMigrations} applied, ${result.pendingMigrations} pending, ${result.report.aheadCount} ahead).`,
    );
    if (!forMigrate && !result.report.compatible) {
      console.error(
        `[db:ready] Incompatible schema: pending=${result.report.pendingTags.join(',') || 'none'} missingTables=${result.report.missingTables.length} missingColumns=${result.report.missingColumns.length}`,
      );
      process.exit(1);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[db:ready] Database readiness check failed: ${message}`);
    process.exit(1);
  }
}
