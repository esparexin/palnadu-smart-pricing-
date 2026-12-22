import type { ServerConfig } from '@palnadu/server-config';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { formatDbTargetSummary, isPooledDatabaseUrl, resolveDbSslOption } from './db-url.js';
import { inspectDatabaseCompatibility } from './migration-inspect.js';
import { resolveDefaultMigrationsFolder } from './migration-journal.js';
import type { DatabaseMigrationReport } from './migration-state.js';
import * as schema from './schema.js';

export const MIGRATION_ADVISORY_LOCK_KEY = 749182041;
export const DEFAULT_MIGRATION_LOCK_TIMEOUT_MS = 5000;
export const DEFAULT_MIGRATION_STATEMENT_TIMEOUT_MS = 60000;

export interface ControlledMigrationOptions {
  migrationsFolder?: string;
  lockTimeoutMs?: number;
  statementTimeoutMs?: number;
  requireDirectUrl?: boolean;
}

export interface ControlledMigrationResult {
  targetSummary: string;
  usedDirectUrl: boolean;
  sessionPid: number;
  lockTimeoutSetting: string;
  statementTimeoutSetting: string;
  appliedTags: string[];
  before: DatabaseMigrationReport;
  after: DatabaseMigrationReport;
}

function validateTimeoutMs(value: number | undefined, fallback: number, name: string): number {
  const effective = value ?? fallback;
  if (!Number.isInteger(effective) || effective <= 0 || effective > 600_000) {
    throw new Error(`Invalid ${name}: expected integer milliseconds between 1 and 600000.`);
  }
  return effective;
}

function resolveDirectMigrationTarget(
  config: Pick<ServerConfig, 'databaseUrl' | 'databaseDirectUrl' | 'nodeEnv'>,
  requireDirectUrl: boolean,
): { targetUrl: string; usedDirectUrl: boolean } {
  if (requireDirectUrl && !config.databaseDirectUrl) {
    throw new Error(
      'DATABASE_DIRECT_URL is required for controlled migrations in production or direct-required mode.',
    );
  }
  const usedDirectUrl = Boolean(config.databaseDirectUrl);
  const targetUrl = config.databaseDirectUrl ?? config.databaseUrl;
  if (isPooledDatabaseUrl(targetUrl)) {
    throw new Error(
      'Refusing to run migrations against a pooled database connection. Provide a direct URL via DATABASE_DIRECT_URL.',
    );
  }
  return { targetUrl, usedDirectUrl };
}

async function verifySessionState(
  sql: postgres.Sql,
  expectedPid?: number,
): Promise<{ pid: number; lockTimeoutSetting: string; statementTimeoutSetting: string }> {
  const rows = await sql<{ pid: number; lock_timeout: string; statement_timeout: string }[]>`
    select
      pg_backend_pid() as pid,
      current_setting('lock_timeout') as lock_timeout,
      current_setting('statement_timeout') as statement_timeout
  `;
  const row = rows[0];
  if (!row || row.lock_timeout === '0' || row.statement_timeout === '0') {
    throw new Error(
      `PostgreSQL session timeouts are not enforced (lock_timeout=${row?.lock_timeout ?? 'unset'}, statement_timeout=${row?.statement_timeout ?? 'unset'}).`,
    );
  }
  if (expectedPid !== undefined && row.pid !== expectedPid) {
    throw new Error(
      `PostgreSQL session backend PID changed during migration (${expectedPid} -> ${row.pid}), advisory lock cannot be guaranteed.`,
    );
  }
  return {
    pid: row.pid,
    lockTimeoutSetting: row.lock_timeout,
    statementTimeoutSetting: row.statement_timeout,
  };
}

async function assertAdvisoryLockHeldBySession(sql: postgres.Sql, pid: number): Promise<void> {
  const rows = await sql<{ granted: boolean }[]>`
    select granted from pg_locks
    where locktype = 'advisory'
      and objid = ${MIGRATION_ADVISORY_LOCK_KEY}
      and pid = ${pid}
      and granted = true
  `;
  if (rows.length === 0) {
    throw new Error(
      `Advisory lock ${MIGRATION_ADVISORY_LOCK_KEY} is not held by migration session pid=${pid}.`,
    );
  }
}

function formatReportIssues(report: DatabaseMigrationReport): string {
  return (
    [
      ...report.hashMismatches.map((m) => `hash mismatch on "${m.tag}"`),
      ...report.orderViolations,
      ...report.missingTables.map((t) => `missing table "${t}"`),
      ...report.missingColumns.map((c) => `missing column "${c}"`),
      ...report.incompatibleSchemaChanges,
    ].join('; ') || `status=${report.status}`
  );
}

/** Runs Drizzle migrations over a single direct PG session with verified timeouts and advisory lock. */
export async function runControlledMigrations(
  config: Pick<ServerConfig, 'databaseUrl' | 'databaseDirectUrl' | 'dbSsl' | 'nodeEnv'>,
  options: ControlledMigrationOptions = {},
): Promise<ControlledMigrationResult> {
  const lockTimeoutMs = validateTimeoutMs(
    options.lockTimeoutMs,
    DEFAULT_MIGRATION_LOCK_TIMEOUT_MS,
    'lockTimeoutMs',
  );
  const statementTimeoutMs = validateTimeoutMs(
    options.statementTimeoutMs,
    DEFAULT_MIGRATION_STATEMENT_TIMEOUT_MS,
    'statementTimeoutMs',
  );
  const requireDirectUrl = options.requireDirectUrl ?? config.nodeEnv === 'production';
  const migrationsFolder = options.migrationsFolder ?? resolveDefaultMigrationsFolder();
  const { targetUrl, usedDirectUrl } = resolveDirectMigrationTarget(config, requireDirectUrl);

  const sql = postgres(targetUrl, {
    connect_timeout: 15,
    idle_timeout: 0,
    max: 1,
    ssl: resolveDbSslOption(targetUrl, config),
    connection: { lock_timeout: lockTimeoutMs, statement_timeout: statementTimeoutMs },
  });

  let lockHeld = false;
  try {
    const initial = await verifySessionState(sql);
    const [lockRow] = await sql<{ locked: boolean }[]>`
      select pg_try_advisory_lock(${MIGRATION_ADVISORY_LOCK_KEY}) as locked
    `;
    if (!lockRow?.locked) {
      throw new Error(
        `Migration aborted: advisory lock ${MIGRATION_ADVISORY_LOCK_KEY} is already held by another session.`,
      );
    }
    lockHeld = true;
    await assertAdvisoryLockHeldBySession(sql, initial.pid);

    const before = await inspectDatabaseCompatibility(sql, {
      migrationsFolder,
      skipSchemaCheck: true,
    });
    if (before.status === 'corrupted') {
      throw new Error(
        `Migration pre-flight rejected corrupted journal: ${formatReportIssues(before)}`,
      );
    }

    await migrate(drizzle(sql, { schema }), { migrationsFolder });
    await verifySessionState(sql, initial.pid);
    await assertAdvisoryLockHeldBySession(sql, initial.pid);

    const after = await inspectDatabaseCompatibility(sql, { migrationsFolder });
    if (!after.compatible || after.pendingTags.length > 0) {
      throw new Error(`Post-migration verification failed (${formatReportIssues(after)}).`);
    }

    return {
      targetSummary: formatDbTargetSummary(targetUrl),
      usedDirectUrl,
      sessionPid: initial.pid,
      lockTimeoutSetting: initial.lockTimeoutSetting,
      statementTimeoutSetting: initial.statementTimeoutSetting,
      appliedTags: before.pendingTags,
      before,
      after,
    };
  } finally {
    if (lockHeld) {
      await sql`select pg_advisory_unlock(${MIGRATION_ADVISORY_LOCK_KEY})`.catch(() => undefined);
    }
    await sql.end({ timeout: 5 });
  }
}
