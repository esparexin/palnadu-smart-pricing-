import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { DatabaseMigrationReport } from '../packages/persistence/src/migration-state.ts';
import { checkDatabaseReadiness, type DbReadinessResult } from './db-ready.ts';
import type { BackupRestoreEvidence } from './release-gate-evidence.ts';
import { collectPreflightEvidence, type WriteFreezeEvidence } from './release-gate-freeze.ts';

export interface ReleaseGateStageResult {
  stage:
    | 'database_preflight'
    | 'backup_and_restore'
    | 'maintenance_write_freeze'
    | 'migration_execution'
    | 'post_migration_verify'
    | 'backend_readiness'
    | 'frontend_compatibility'
    | 'production_smoke_tests'
    | 'reopen_and_recovery';
  passed: boolean;
  detail: string;
}

export interface PreflightGateInput {
  readiness: Pick<DbReadinessResult, 'usedDirectUrl' | 'isPooledTarget' | 'report'>;
  requireDirectUrl: boolean;
  backup: BackupRestoreEvidence;
  writeFreeze: WriteFreezeEvidence;
}

export interface PostReleaseGateInput {
  report: DatabaseMigrationReport;
  apiHealthStatus: number;
  apiReadyStatus: number;
  publicCatalogueStatuses: number[];
  frontendChecks: Array<{ name: string; status: number }>;
  writesReopenedConfirmed: boolean;
}

function evaluateDbPreflightStage(
  readiness: PreflightGateInput['readiness'],
  requireDirectUrl: boolean,
): ReleaseGateStageResult {
  const directOk = !readiness.isPooledTarget && (!requireDirectUrl || readiness.usedDirectUrl);
  const { status, hashMismatches, orderViolations, appliedCount, expectedCount, pendingTags } =
    readiness.report;
  const passed =
    directOk &&
    status !== 'corrupted' &&
    status !== 'incompatible_ahead' &&
    hashMismatches.length === 0 &&
    orderViolations.length === 0;
  return {
    stage: 'database_preflight',
    passed,
    detail: passed
      ? `journal valid (${appliedCount}/${expectedCount} applied, ${pendingTags.length} pending)`
      : `direct=${directOk}, status=${status}, hashes=${hashMismatches.length}, order=${orderViolations.length}`,
  };
}

function evaluateBackupStage(backup: BackupRestoreEvidence): ReleaseGateStageResult {
  const passed = backup.verified && backup.backupSizeBytes > 0;
  return {
    stage: 'backup_and_restore',
    passed,
    detail: passed
      ? `pg_restore TOC + isolated ${backup.restoreTargetSummary} parity verified (${backup.backupSizeBytes} bytes, sha256=${backup.backupSha256?.slice(0, 12)})`
      : (backup.reason ?? 'Backup & isolated restore verification failed.'),
  };
}

function evaluateWriteFreezeStage(writeFreeze: WriteFreezeEvidence): ReleaseGateStageResult {
  const freezeRecorded = Boolean(
    writeFreeze.maintenanceWindowId?.trim() && writeFreeze.apiTrafficPausedConfirmedBy?.trim(),
  );
  const dbQuiescent =
    writeFreeze.activeWriters === 0 &&
    writeFreeze.idleInTransaction === 0 &&
    writeFreeze.exclusiveLocks === 0;
  const passed = freezeRecorded && dbQuiescent;
  return {
    stage: 'maintenance_write_freeze',
    passed,
    detail: passed
      ? `DB quiescent (0 writers/locks) + operator window=${writeFreeze.maintenanceWindowId} paused by=${writeFreeze.apiTrafficPausedConfirmedBy}`
      : `dbQuiescent=${dbQuiescent} (writers=${writeFreeze.activeWriters}, idleTx=${writeFreeze.idleInTransaction}, locks=${writeFreeze.exclusiveLocks}), freezeRecorded=${freezeRecorded} (--maintenance-window & --traffic-paused-by required; manual Render/edge freeze required)`,
  };
}

/** Validates pre-migration compatibility, verified backup/restore parity, and DB write freeze. */
export function evaluatePreflightGate(input: PreflightGateInput): ReleaseGateStageResult[] {
  return [
    evaluateDbPreflightStage(input.readiness, input.requireDirectUrl),
    evaluateBackupStage(input.backup),
    evaluateWriteFreezeStage(input.writeFreeze),
  ];
}

/** Validates post-migration schema, API readiness, frontend status, and write reopening. */
export function evaluatePostReleaseGate(input: PostReleaseGateInput): ReleaseGateStageResult[] {
  const { report, apiHealthStatus, apiReadyStatus, publicCatalogueStatuses, frontendChecks } =
    input;
  const migratedOk =
    report.pendingTags.length === 0 &&
    report.hashMismatches.length === 0 &&
    report.orderViolations.length === 0;
  const schemaOk =
    report.compatible &&
    report.missingTables.length === 0 &&
    report.missingColumns.length === 0 &&
    report.incompatibleSchemaChanges.length === 0;
  const backendOk = apiHealthStatus === 200 && apiReadyStatus === 200;
  const frontendsOk =
    frontendChecks.length > 0 && frontendChecks.every((f) => f.status >= 200 && f.status < 400);
  const smokeOk =
    publicCatalogueStatuses.length > 0 &&
    publicCatalogueStatuses.every((code) => code >= 200 && code < 500);

  return [
    {
      stage: 'migration_execution',
      passed: migratedOk,
      detail: `${report.appliedCount}/${report.expectedCount} applied, pending=${report.pendingTags.length}`,
    },
    {
      stage: 'post_migration_verify',
      passed: schemaOk,
      detail: `status=${report.status}, missingTables=${report.missingTables.length}, missingColumns=${report.missingColumns.length}, incompatible=${report.incompatibleSchemaChanges.length}`,
    },
    {
      stage: 'backend_readiness',
      passed: backendOk,
      detail: `/api/v1/health=${apiHealthStatus}, /api/v1/ready=${apiReadyStatus}`,
    },
    {
      stage: 'frontend_compatibility',
      passed: frontendsOk,
      detail:
        frontendChecks.map((f) => `${f.name}=${f.status}`).join(', ') || 'missing frontend URLs',
    },
    {
      stage: 'production_smoke_tests',
      passed: smokeOk,
      detail: `public endpoints=${publicCatalogueStatuses.join(',') || 'none'}`,
    },
    {
      stage: 'reopen_and_recovery',
      passed: input.writesReopenedConfirmed && backendOk && smokeOk,
      detail: input.writesReopenedConfirmed
        ? 'writes reopened and smoke verified'
        : 'confirm --writes-reopened after smoke passes',
    },
  ];
}

function readFlagValue(argv: string[], name: string): string | undefined {
  const prefix = `${name}=`;
  const match = argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

function reportStageResults(results: ReleaseGateStageResult[]): number {
  for (const r of results) {
    console.info(`[release:gate] ${r.passed ? 'PASS' : 'FAIL'} ${r.stage}: ${r.detail}`);
  }
  return results.every((r) => r.passed) ? 0 : 1;
}

async function fetchStatus(url: string): Promise<number> {
  try {
    const response = await fetch(url, { redirect: 'manual' });
    return response.status;
  } catch {
    return 0;
  }
}

async function runPreflightPhase(root: string, argv: string[]): Promise<number> {
  const readiness = await checkDatabaseReadiness(root, { forMigrate: true });
  const evidence = await collectPreflightEvidence({
    root,
    readiness,
    backupFile: readFlagValue(argv, '--backup-file'),
    restoreDbUrl: readFlagValue(argv, '--restore-db-url'),
    maintenanceWindowId: readFlagValue(argv, '--maintenance-window'),
    apiTrafficPausedConfirmedBy: readFlagValue(argv, '--traffic-paused-by'),
  });
  return reportStageResults(
    evaluatePreflightGate({
      readiness,
      requireDirectUrl: argv.includes('--require-direct') || evidence.requireDirectUrl,
      backup: evidence.backup,
      writeFreeze: evidence.writeFreeze,
    }),
  );
}

async function runVerifyPhase(root: string, argv: string[]): Promise<number> {
  const readiness = await checkDatabaseReadiness(root);
  const apiUrl = readFlagValue(argv, '--api-url')?.replace(/\/+$/, '');
  const storefrontUrl = readFlagValue(argv, '--storefront-url')?.replace(/\/+$/, '');
  const adminUrl = readFlagValue(argv, '--admin-url')?.replace(/\/+$/, '');
  if (!apiUrl || !storefrontUrl || !adminUrl) {
    throw new Error('--phase=verify requires --api-url=..., --storefront-url=..., --admin-url=...');
  }
  const [apiHealthStatus, apiReadyStatus, catStatus, prodStatus, sfStatus, adminStatus] =
    await Promise.all([
      fetchStatus(`${apiUrl}/api/v1/health`),
      fetchStatus(`${apiUrl}/api/v1/ready`),
      fetchStatus(`${apiUrl}/api/v1/public/categories`),
      fetchStatus(`${apiUrl}/api/v1/public/products?limit=5`),
      fetchStatus(storefrontUrl),
      fetchStatus(`${adminUrl}/login`),
    ]);
  return reportStageResults(
    evaluatePostReleaseGate({
      report: readiness.report,
      apiHealthStatus,
      apiReadyStatus,
      publicCatalogueStatuses: [catStatus, prodStatus],
      frontendChecks: [
        { name: 'storefront', status: sfStatus },
        { name: 'admin', status: adminStatus },
      ],
      writesReopenedConfirmed: argv.includes('--writes-reopened'),
    }),
  );
}

async function runCli(root: string, argv: string[]): Promise<number> {
  const phase = readFlagValue(argv, '--phase') ?? 'preflight';
  if (phase === 'preflight') return runPreflightPhase(root, argv);
  if (phase === 'verify') return runVerifyPhase(root, argv);
  throw new Error(`Unsupported --phase=${phase}. Use --phase=preflight or --phase=verify.`);
}

const scriptPath = process.argv[1] === undefined ? '' : resolve(process.argv[1]);
if (scriptPath === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  try {
    process.exit(await runCli(root, process.argv.slice(2)));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[release:gate] Failed: ${message}`);
    process.exit(1);
  }
}
