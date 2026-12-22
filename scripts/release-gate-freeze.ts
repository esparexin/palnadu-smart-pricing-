import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import type { ServerConfig } from '../packages/server-config/src/index.ts';
import { loadEnvIfExists, type DbReadinessResult } from './db-ready.ts';
import {
  verifyBackupAndIsolatedRestore,
  type BackupRestoreEvidence,
  type PgSqlClient,
} from './release-gate-evidence.ts';

export interface WriteFreezeEvidence {
  activeWriters: number;
  idleInTransaction: number;
  exclusiveLocks: number;
  maintenanceWindowId?: string;
  apiTrafficPausedConfirmedBy?: string;
}

/** Queries live PostgreSQL activity/locks to detect concurrent writers during a write-freeze window. */
export async function inspectDatabaseWriteFreeze(
  sql: PgSqlClient,
  options: { maintenanceWindowId?: string; apiTrafficPausedConfirmedBy?: string },
): Promise<WriteFreezeEvidence> {
  const [activity] = await sql<{ active_writers: number; idle_in_tx: number }[]>`
    select
      count(*) filter (
        where state = 'active'
          and query ~* '^\\s*(insert|update|delete|merge|create|alter|drop|truncate|copy)'
      )::int as active_writers,
      count(*) filter (where state like 'idle in transaction%')::int as idle_in_tx
    from pg_stat_activity
    where datname = current_database()
      and pid <> pg_backend_pid()
  `;
  const [locks] = await sql<{ exclusive_locks: number }[]>`
    select count(*)::int as exclusive_locks
    from pg_locks
    where pid <> pg_backend_pid()
      and locktype in ('relation', 'tuple', 'transactionid')
      and mode ilike '%ExclusiveLock%'
  `;
  return {
    activeWriters: activity?.active_writers ?? 0,
    idleInTransaction: activity?.idle_in_tx ?? 0,
    exclusiveLocks: locks?.exclusive_locks ?? 0,
    maintenanceWindowId: options.maintenanceWindowId,
    apiTrafficPausedConfirmedBy: options.apiTrafficPausedConfirmedBy,
  };
}

/** Collects target DB backup parity and live quiescence evidence for preflight gating. */
export async function collectPreflightEvidence(params: {
  root: string;
  readiness: Pick<DbReadinessResult, 'targetSummary' | 'appliedMigrations'>;
  backupFile?: string;
  restoreDbUrl?: string;
  maintenanceWindowId?: string;
  apiTrafficPausedConfirmedBy?: string;
}): Promise<{
  requireDirectUrl: boolean;
  backup: BackupRestoreEvidence;
  writeFreeze: WriteFreezeEvidence;
}> {
  loadEnvIfExists(params.root);
  const { parseServerConfig } = (await import(
    resolve(params.root, 'packages/server-config/dist/index.js')
  )) as { parseServerConfig: (env: Record<string, string | undefined>) => ServerConfig };
  const persistence = (await import(
    resolve(params.root, 'packages/persistence/dist/index.js')
  )) as {
    resolveDbSslOption: (
      url: string,
      cfg: Pick<ServerConfig, 'dbSsl' | 'nodeEnv'>,
    ) => 'require' | boolean | undefined;
  };
  const config = parseServerConfig(process.env);
  const targetUrl = config.databaseDirectUrl ?? config.databaseUrl;
  const req = createRequire(import.meta.url);
  const { default: pgFactory } = (await import(
    req.resolve('postgres', { paths: [resolve(params.root, 'packages/persistence')] })
  )) as { default: (url: string, opts: Record<string, unknown>) => PgSqlClient };
  const targetSql = pgFactory(targetUrl, {
    connect_timeout: 10,
    idle_timeout: 5,
    max: 1,
    ssl: persistence.resolveDbSslOption(targetUrl, config),
  });
  try {
    const backup = await verifyBackupAndIsolatedRestore({
      root: params.root,
      config,
      targetSql,
      targetSummary: params.readiness.targetSummary,
      targetAppliedCount: params.readiness.appliedMigrations,
      backupFile: params.backupFile,
      restoreDbUrl: params.restoreDbUrl,
    });
    const writeFreeze = await inspectDatabaseWriteFreeze(targetSql, {
      maintenanceWindowId: params.maintenanceWindowId,
      apiTrafficPausedConfirmedBy: params.apiTrafficPausedConfirmedBy,
    });
    return { requireDirectUrl: config.nodeEnv === 'production', backup, writeFreeze };
  } finally {
    await targetSql.end({ timeout: 3 });
  }
}
