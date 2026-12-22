import { describe, expect, it } from 'vitest';
import type { DatabaseMigrationReport } from '../packages/persistence/src/migration-state.ts';
import { evaluatePostReleaseGate, evaluatePreflightGate } from './release-gate.ts';

function makeReport(overrides: Partial<DatabaseMigrationReport> = {}): DatabaseMigrationReport {
  return {
    status: 'compatible',
    compatible: true,
    appliedCount: 32,
    expectedCount: 32,
    pendingTags: [],
    aheadCount: 0,
    hashMismatches: [],
    orderViolations: [],
    missingTables: [],
    missingColumns: [],
    incompatibleSchemaChanges: [],
    ...overrides,
  };
}

describe('coordinated manual release gate evaluation', () => {
  it('passes preflight only with verified TOC/restore parity, quiescent DB, and freeze window record', () => {
    const ok = evaluatePreflightGate({
      readiness: {
        usedDirectUrl: true,
        isPooledTarget: false,
        report: makeReport({
          status: 'behind',
          compatible: false,
          appliedCount: 28,
          pendingTags: ['0028'],
        }),
      },
      requireDirectUrl: true,
      backup: {
        verified: true,
        backupSizeBytes: 120_000,
        backupSha256: 'abc123def456',
        restoreTargetSummary: '127.0.0.1:5432/palnadu_restore_rehearsal',
        restoredMigrations: 28,
      },
      writeFreeze: {
        activeWriters: 0,
        idleInTransaction: 0,
        exclusiveLocks: 0,
        maintenanceWindowId: 'MW-20261221-01',
        apiTrafficPausedConfirmedBy: 'owner',
      },
    });
    expect(ok.every((s) => s.passed)).toBe(true);
  });

  it('rejects preflight on pooled URLs, unverified restore, active PG writers, or missing freeze record', () => {
    const fail = evaluatePreflightGate({
      readiness: {
        usedDirectUrl: false,
        isPooledTarget: true,
        report: makeReport({
          status: 'incompatible_ahead',
          compatible: false,
          hashMismatches: [{ tag: '0029', expectedHash: 'a', actualHash: 'b', appliedId: 30 }],
        }),
      },
      requireDirectUrl: true,
      backup: {
        verified: false,
        backupSizeBytes: 1024,
        reason: 'Restore verification database row count mismatch',
      },
      writeFreeze: {
        activeWriters: 1,
        idleInTransaction: 1,
        exclusiveLocks: 1,
      },
    });
    expect(fail.every((s) => !s.passed)).toBe(true);
  });

  it('rejects post-release gate on 503 readiness, behind/incompatible DB, or 500 smoke errors', () => {
    const fail = evaluatePostReleaseGate({
      report: makeReport({
        status: 'incompatible_ahead',
        compatible: false,
        incompatibleSchemaChanges: ['Unsupported extra column products.bad_col'],
      }),
      apiHealthStatus: 200,
      apiReadyStatus: 503,
      publicCatalogueStatuses: [500, 200],
      frontendChecks: [
        { name: 'storefront', status: 200 },
        { name: 'admin', status: 200 },
      ],
      writesReopenedConfirmed: false,
    });
    expect(fail.map((s) => s.passed)).toEqual([true, false, false, true, false, false]);
  });

  it('passes all post-migration and smoke stages when schema, readiness, frontends, and reopen pass', () => {
    const pass = evaluatePostReleaseGate({
      report: makeReport(),
      apiHealthStatus: 200,
      apiReadyStatus: 200,
      publicCatalogueStatuses: [200, 200],
      frontendChecks: [
        { name: 'storefront', status: 200 },
        { name: 'admin', status: 200 },
      ],
      writesReopenedConfirmed: true,
    });
    expect(pass.every((s) => s.passed)).toBe(true);
  });
});
