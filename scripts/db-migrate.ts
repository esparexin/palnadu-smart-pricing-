import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ControlledMigrationOptions,
  ControlledMigrationResult,
} from '../packages/persistence/src/migration-runner.ts';
import type { ServerConfig } from '../packages/server-config/src/index.ts';
import { loadEnvIfExists } from './db-ready.ts';

function parseOptionalPositiveInt(raw: string | undefined, label: string): number | undefined {
  if (!raw || raw.trim().length === 0) return undefined;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid ${label}: expected a positive integer.`);
  }
  return parsed;
}

/** Executes controlled Drizzle migrations via `@palnadu/persistence` with session timeouts. */
export async function executeControlledMigrateCli(
  root: string,
  argv: string[],
): Promise<ControlledMigrationResult> {
  loadEnvIfExists(root);
  const { parseServerConfig } = (await import(
    resolve(root, 'packages/server-config/dist/index.js')
  )) as {
    parseServerConfig: (env: Record<string, string | undefined>) => ServerConfig;
  };
  const { runControlledMigrations } = (await import(
    resolve(root, 'packages/persistence/dist/index.js')
  )) as {
    runControlledMigrations: (
      cfg: Pick<ServerConfig, 'databaseUrl' | 'databaseDirectUrl' | 'dbSsl' | 'nodeEnv'>,
      opts?: ControlledMigrationOptions,
    ) => Promise<ControlledMigrationResult>;
  };

  const config = parseServerConfig(process.env);
  return runControlledMigrations(config, {
    requireDirectUrl: argv.includes('--require-direct') || config.nodeEnv === 'production',
    lockTimeoutMs: parseOptionalPositiveInt(process.env.DB_LOCK_TIMEOUT_MS, 'DB_LOCK_TIMEOUT_MS'),
    statementTimeoutMs: parseOptionalPositiveInt(
      process.env.DB_STATEMENT_TIMEOUT_MS,
      'DB_STATEMENT_TIMEOUT_MS',
    ),
  });
}

const scriptPath = process.argv[1] === undefined ? '' : resolve(process.argv[1]);
if (scriptPath === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  try {
    const result = await executeControlledMigrateCli(root, process.argv.slice(2));
    const appliedText =
      result.appliedTags.length > 0 ? result.appliedTags.join(', ') : 'none (already up to date)';
    console.info(
      `[db:migrate] Success on ${result.targetSummary} (directUrl=${String(result.usedDirectUrl)}, lock_timeout=${result.lockTimeoutSetting}, statement_timeout=${result.statementTimeoutSetting}). Applied: ${appliedText}. Post-status=${result.after.status} (${result.after.appliedCount}/${result.after.expectedCount}).`,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[db:migrate] Controlled migration failed: ${message}`);
    process.exit(1);
  }
}
