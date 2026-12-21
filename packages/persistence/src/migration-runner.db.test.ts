import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import postgres from 'postgres';
import { inspectDatabaseCompatibility } from './migration-inspect.js';
import { resolveDefaultMigrationsFolder } from './migration-journal.js';
import { MIGRATION_ADVISORY_LOCK_KEY, runControlledMigrations } from './migration-runner.js';

const baseTestUrl = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const canRunDbTests = Boolean(baseTestUrl);

function replaceDatabaseName(rawUrl: string, dbName: string): string {
  const parsed = new URL(rawUrl);
  parsed.pathname = `/${dbName}`;
  return parsed.toString();
}

describe.skipIf(!canRunDbTests)('controlled migration runner and PG17 session governance', () => {
  const disposableDbName = `palnadu_mig_gov_${Date.now()}`;
  let adminSql: postgres.Sql;
  let disposableUrl = '';

  beforeAll(async () => {
    adminSql = postgres(replaceDatabaseName(baseTestUrl!, 'postgres'), { max: 1 });
    await adminSql.unsafe(`DROP DATABASE IF EXISTS "${disposableDbName}" WITH (FORCE)`);
    await adminSql.unsafe(`CREATE DATABASE "${disposableDbName}"`);
    disposableUrl = replaceDatabaseName(baseTestUrl!, disposableDbName);
  });

  afterAll(async () => {
    if (adminSql) {
      await adminSql
        .unsafe(`DROP DATABASE IF EXISTS "${disposableDbName}" WITH (FORCE)`)
        .catch(() => {});
      await adminSql.end({ timeout: 3 });
    }
  });

  it('rejects pooled database URLs and enforces DATABASE_DIRECT_URL in production mode', async () => {
    await expect(
      runControlledMigrations({
        databaseUrl: 'postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require',
        nodeEnv: 'development',
      }),
    ).rejects.toThrow(/pooled/i);

    await expect(
      runControlledMigrations({
        databaseUrl: disposableUrl,
        nodeEnv: 'production',
      }),
    ).rejects.toThrow(/DATABASE_DIRECT_URL is required/i);
  });

  it('applies full migrations with verified session timeouts even when PGOPTIONS is absent/ignored', async () => {
    const prevPgOptions = process.env.PGOPTIONS;
    process.env.PGOPTIONS = '-c lock_timeout=99999 -c statement_timeout=99999';
    try {
      const result = await runControlledMigrations(
        {
          databaseUrl: 'postgres://user:pass@pooled.db.prisma.io:5432/postgres?sslmode=require',
          databaseDirectUrl: disposableUrl,
          nodeEnv: 'test',
        },
        {
          requireDirectUrl: true,
          lockTimeoutMs: 4500,
          statementTimeoutMs: 45000,
        },
      );
      expect(result.usedDirectUrl).toBe(true);
      expect(result.lockTimeoutSetting).toBe('4500ms');
      expect(result.statementTimeoutSetting).toBe('45s');
      expect(result.before.status).toBe('uninitialized');
      expect(result.after.status).toBe('compatible');
      expect(result.after.compatible).toBe(true);
      expect(result.after.pendingTags).toEqual([]);
      expect(result.after.missingTables).toEqual([]);
      expect(result.after.missingColumns).toEqual([]);
    } finally {
      if (prevPgOptions === undefined) delete process.env.PGOPTIONS;
      else process.env.PGOPTIONS = prevPgOptions;
    }
  });

  it('blocks concurrent migrations with advisory lock and unlocks cleanly afterward', async () => {
    const holder = postgres(disposableUrl, { max: 1 });
    try {
      const [lock] = await holder<{ locked: boolean }[]>`
        select pg_try_advisory_lock(${MIGRATION_ADVISORY_LOCK_KEY}) as locked
      `;
      expect(lock?.locked).toBe(true);

      const holderPidRows = await holder<{ pid: number }[]>`select pg_backend_pid() as pid`;
      const lockCheck = await holder<{ granted: boolean }[]>`
        select granted from pg_locks
        where locktype = 'advisory'
          and objid = ${MIGRATION_ADVISORY_LOCK_KEY}
          and pid = ${holderPidRows[0]!.pid}
          and granted = true
      `;
      expect(lockCheck).toHaveLength(1);

      await expect(
        runControlledMigrations({
          databaseUrl: disposableUrl,
          databaseDirectUrl: disposableUrl,
          nodeEnv: 'test',
        }),
      ).rejects.toThrow(/advisory lock/i);
    } finally {
      await holder`select pg_advisory_unlock(${MIGRATION_ADVISORY_LOCK_KEY})`.catch(() => {});
      await holder.end({ timeout: 3 });
    }

    const observer = postgres(disposableUrl, { max: 1 });
    try {
      const result = await runControlledMigrations({
        databaseUrl: disposableUrl,
        databaseDirectUrl: disposableUrl,
        nodeEnv: 'test',
      });
      expect(result.sessionPid).toBeGreaterThan(0);
      const remainingLocks = await observer<{ count: number }[]>`
        select count(*)::int as count from pg_locks
        where locktype = 'advisory' and objid = ${MIGRATION_ADVISORY_LOCK_KEY}
      `;
      expect(remainingLocks[0]?.count).toBe(0);
    } finally {
      await observer.end({ timeout: 3 });
    }
  });

  it('rolls back partial migration failure atomically without advancing __drizzle_migrations', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'palnadu-mig-partial-'));
    const sourceDir = resolveDefaultMigrationsFolder();
    const journal = JSON.parse(readFileSync(resolve(sourceDir, 'meta/_journal.json'), 'utf8')) as {
      entries: Array<{
        idx: number;
        version: string;
        when: number;
        tag: string;
        breakpoints: boolean;
      }>;
    };

    try {
      const sqlFiles = journal.entries.map((entry) => entry.tag);
      writeFileSync(resolve(tempDir, 'meta-tmp.json'), '');
      for (const tag of sqlFiles) {
        copyFileSync(resolve(sourceDir, `${tag}.sql`), resolve(tempDir, `${tag}.sql`));
      }
      const badTag = '9999_intentional_partial_failure';
      writeFileSync(
        resolve(tempDir, `${badTag}.sql`),
        'CREATE TABLE "tmp_partial_guard_test" ("id" integer); INVALID_SQL_SYNTAX_ERROR;',
      );
      const nextJournal = {
        version: '7',
        dialect: 'postgresql',
        entries: [
          ...journal.entries,
          {
            idx: journal.entries.length,
            version: '7',
            when: (journal.entries[journal.entries.length - 1]?.when ?? 0) + 1000,
            tag: badTag,
            breakpoints: true,
          },
        ],
      };
      const metaDir = resolve(tempDir, 'meta');
      mkdirSync(metaDir, { recursive: true });
      writeFileSync(resolve(metaDir, '_journal.json'), JSON.stringify(nextJournal));

      await expect(
        runControlledMigrations(
          { databaseUrl: disposableUrl, databaseDirectUrl: disposableUrl, nodeEnv: 'test' },
          { migrationsFolder: tempDir },
        ),
      ).rejects.toThrow();

      const verifySql = postgres(disposableUrl, { max: 1 });
      try {
        const [{ exists }] = await verifySql<{ exists: string | null }[]>`
          select to_regclass('public.tmp_partial_guard_test') as exists
        `;
        expect(exists).toBeNull();
        const report = await inspectDatabaseCompatibility(verifySql);
        expect(report.status).toBe('compatible');
        expect(report.appliedCount).toBe(journal.entries.length);
        const locksAfterFail = await verifySql<{ count: number }[]>`
          select count(*)::int as count from pg_locks
          where locktype = 'advisory' and objid = ${MIGRATION_ADVISORY_LOCK_KEY}
        `;
        expect(locksAfterFail[0]?.count).toBe(0);
      } finally {
        await verifySql.end({ timeout: 3 });
      }
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });
});
