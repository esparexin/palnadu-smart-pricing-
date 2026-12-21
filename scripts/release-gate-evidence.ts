import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import type { ServerConfig } from '../packages/server-config/src/index.ts';

export interface PgSqlClient {
  <T = Record<string, unknown>[]>(strings: TemplateStringsArray, ...values: unknown[]): Promise<T>;
  end(options?: { timeout?: number }): Promise<void>;
}

export interface BackupRestoreEvidence {
  verified: boolean;
  reason?: string;
  backupSizeBytes: number;
  backupSha256?: string;
  restoreTargetSummary?: string;
  restoredMigrations?: number;
  rowCountParity?: Record<string, number>;
}

const CORE_PARITY_TABLES = [
  'shops',
  'categories',
  'brands',
  'products',
  'quotation_requests',
] as const;

function resolvePgRestoreBinary(): string {
  const brewPg17 = '/opt/homebrew/opt/postgresql@17/bin/pg_restore';
  if (existsSync(brewPg17)) return brewPg17;
  return 'pg_restore';
}

async function queryCoreTableCounts(sql: PgSqlClient): Promise<Record<string, number>> {
  const [row] = await sql<Record<string, number>[]>`
    select
      (select count(*)::int from shops) as shops,
      (select count(*)::int from categories) as categories,
      (select count(*)::int from brands) as brands,
      (select count(*)::int from products) as products,
      (select count(*)::int from quotation_requests) as quotation_requests
  `;
  return row ?? {};
}

/** Verifies PG17 dump archive TOC and compares restored DB journal and row counts against target DB. */
export async function verifyBackupAndIsolatedRestore(params: {
  root: string;
  config: Pick<ServerConfig, 'databaseUrl' | 'databaseDirectUrl' | 'dbSsl' | 'nodeEnv'>;
  targetSql: PgSqlClient;
  targetSummary: string;
  targetAppliedCount: number;
  backupFile?: string;
  restoreDbUrl?: string;
}): Promise<BackupRestoreEvidence> {
  const { root, config, targetSql, targetSummary, targetAppliedCount, backupFile, restoreDbUrl } =
    params;
  if (!backupFile || !restoreDbUrl) {
    return {
      verified: false,
      backupSizeBytes: 0,
      reason: 'Both --backup-file=<path> and --restore-db-url=<isolated PG17 URL> are required.',
    };
  }
  if (!existsSync(backupFile)) {
    return { verified: false, backupSizeBytes: 0, reason: `Backup file not found: ${backupFile}` };
  }
  const size = statSync(backupFile).size;
  if (size <= 0) {
    return { verified: false, backupSizeBytes: 0, reason: `Backup file is empty: ${backupFile}` };
  }

  const toc = execFileSync(resolvePgRestoreBinary(), ['--list', backupFile], { encoding: 'utf8' });
  const missingTocTables = CORE_PARITY_TABLES.filter(
    (table) => !new RegExp(`TABLE DATA\\s+public\\s+${table}\\b`).test(toc),
  );
  if (missingTocTables.length > 0) {
    return {
      verified: false,
      backupSizeBytes: size,
      reason: `Backup archive missing TABLE DATA entries: ${missingTocTables.join(', ')}`,
    };
  }

  const persistence = (await import(resolve(root, 'packages/persistence/dist/index.js'))) as {
    formatDbTargetSummary: (raw: string) => string;
    isPooledDatabaseUrl: (rawUrl: string) => boolean;
    resolveDbSslOption: (
      url: string,
      cfg: Pick<ServerConfig, 'dbSsl' | 'nodeEnv'>,
    ) => 'require' | boolean | undefined;
    inspectDatabaseCompatibility: (
      sql: PgSqlClient,
      opts?: { skipSchemaCheck?: boolean },
    ) => Promise<{
      appliedCount: number;
      hashMismatches: Array<{ tag: string; expectedHash: string; actualHash: string }>;
      orderViolations: string[];
    }>;
  };
  const restoreSummary = persistence.formatDbTargetSummary(restoreDbUrl);
  if (
    restoreSummary === targetSummary ||
    restoreSummary === persistence.formatDbTargetSummary(config.databaseUrl)
  ) {
    return {
      verified: false,
      backupSizeBytes: size,
      restoreTargetSummary: restoreSummary,
      reason:
        'Restore verification database must be isolated and distinct from the target database.',
    };
  }
  if (persistence.isPooledDatabaseUrl(restoreDbUrl)) {
    return {
      verified: false,
      backupSizeBytes: size,
      restoreTargetSummary: restoreSummary,
      reason:
        'Restore verification database URL must be a direct non-pooled PostgreSQL connection.',
    };
  }

  const req = createRequire(import.meta.url);
  const postgresPath = req.resolve('postgres', { paths: [resolve(root, 'packages/persistence')] });
  const { default: pgFactory } = (await import(postgresPath)) as {
    default: (url: string, opts: Record<string, unknown>) => PgSqlClient;
  };
  const restoreSql = pgFactory(restoreDbUrl, {
    connect_timeout: 10,
    idle_timeout: 5,
    max: 1,
    ssl: persistence.resolveDbSslOption(restoreDbUrl, config),
  });

  try {
    const restoreReport = await persistence.inspectDatabaseCompatibility(restoreSql, {
      skipSchemaCheck: true,
    });
    if (
      restoreReport.orderViolations.length > 0 ||
      restoreReport.hashMismatches.length > 0 ||
      restoreReport.appliedCount !== targetAppliedCount
    ) {
      return {
        verified: false,
        backupSizeBytes: size,
        restoreTargetSummary: restoreSummary,
        reason: `Restored DB journal mismatch (restore=${restoreReport.appliedCount}, target=${targetAppliedCount}, order=${restoreReport.orderViolations.length}, hashes=${restoreReport.hashMismatches.length}).`,
      };
    }

    const [targetCounts, restoreCounts] = await Promise.all([
      queryCoreTableCounts(targetSql),
      queryCoreTableCounts(restoreSql),
    ]);
    for (const table of CORE_PARITY_TABLES) {
      if (targetCounts[table] !== restoreCounts[table]) {
        return {
          verified: false,
          backupSizeBytes: size,
          restoreTargetSummary: restoreSummary,
          reason: `Row-count mismatch on ${table} (target=${targetCounts[table]}, restore=${restoreCounts[table]}).`,
        };
      }
    }

    const backupSha256 = createHash('sha256').update(readFileSync(backupFile)).digest('hex');
    return {
      verified: true,
      backupSizeBytes: size,
      backupSha256,
      restoreTargetSummary: restoreSummary,
      restoredMigrations: restoreReport.appliedCount,
      rowCountParity: restoreCounts,
    };
  } finally {
    await restoreSql.end({ timeout: 3 });
  }
}
