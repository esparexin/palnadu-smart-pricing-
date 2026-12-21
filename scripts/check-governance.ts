import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  isTestOrDeclarationFile,
  JUSTIFIED_FILE_SIZE_EXCEPTIONS,
  LINE_BUDGET_LIMITS,
  SCANNED_DIRS,
  ZERO_BASELINE_LOCKED,
  type GovernanceViolation,
} from './governance-policy.ts';
import {
  evaluateRatchet,
  loadLineBudgetBaseline,
  measureBudgetViolations,
} from './governance-ratchet.ts';
import {
  checkCircularDependencies,
  checkNaming,
  checkProhibitedPatterns,
  checkSecrets,
} from './governance-rules.ts';

export {
  checkCircularDependencies,
  checkNaming,
  checkProhibitedPatterns,
  checkSecrets,
  evaluateRatchet,
  JUSTIFIED_FILE_SIZE_EXCEPTIONS,
  loadLineBudgetBaseline,
  measureBudgetViolations,
  type GovernanceViolation,
};

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  'coverage',
  '.next',
  '.next-dev',
  '.next-verify',
  '.palnadu-dev',
]);

async function scan(current: string, root: string, acc: string[]): Promise<void> {
  let entries;
  try {
    entries = await readdir(current, { withFileTypes: true });
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === 'ENOENT') return;
    throw err;
  }
  for (const e of entries) {
    if (IGNORED_DIRS.has(e.name)) continue;
    const full = join(current, e.name);
    if (e.isDirectory()) {
      if (!relative(root, full).startsWith('packages/persistence/drizzle')) {
        await scan(full, root, acc);
      }
    } else if (e.isFile() && /\.(ts|tsx|js|mjs)$/.test(e.name)) {
      acc.push(relative(root, full));
    }
  }
}

export async function getTrackedFiles(root: string): Promise<string[]> {
  const result: string[] = [];
  for (const dirName of SCANNED_DIRS) {
    await scan(join(root, dirName), root, result);
  }
  return result.sort();
}

export async function checkFileLimits(
  root: string,
  files: string[],
): Promise<GovernanceViolation[]> {
  const measured = await measureBudgetViolations(root, files);
  const baseline = await loadLineBudgetBaseline(root);
  return evaluateRatchet(measured, baseline);
}

export async function checkContractsSsot(
  root: string,
  files: string[],
): Promise<GovernanceViolation[]> {
  const violations: GovernanceViolation[] = [];
  for (const rel of files) {
    if (!rel.startsWith('packages/contracts/')) continue;
    const content = await readFile(join(root, rel), 'utf8');
    if (/@palnadu\/(api|persistence|server-config)/.test(content)) {
      violations.push({
        file: rel,
        rule: 'contracts-ssot-violation',
        message:
          'packages/contracts must not import from higher-level packages (strict leaf package).',
      });
    }
  }
  return violations;
}

const FRONTEND_PKG_PREFIXES = [
  'apps/web/src/',
  'apps/storefront/src/',
  'apps/admin/src/',
  'packages/ui/src/',
  'packages/admin-features/src/',
  'packages/storefront-features/src/',
];

const SERVER_ENV_ALLOWED_FILES = new Set([
  'apps/api/src/main.ts',
  'apps/api/src/seed-admin.ts',
  'packages/persistence/src/whatsapp-crypto.ts',
]);

export async function checkArchitectureSsot(
  root: string,
  files: string[],
): Promise<GovernanceViolation[]> {
  const violations: GovernanceViolation[] = [];
  for (const rel of files) {
    if (isTestOrDeclarationFile(rel)) continue;
    const isFrontendSrc = FRONTEND_PKG_PREFIXES.some((p) => rel.startsWith(p));
    const isFrontendOrClient = isFrontendSrc || rel.startsWith('packages/api-client/src/');
    const isBackendSrc =
      rel.startsWith('apps/api/src/') || rel.startsWith('packages/persistence/src/');
    if (!isFrontendOrClient && !isBackendSrc) continue;

    const content = await readFile(join(root, rel), 'utf8');
    if (isFrontendOrClient && /@palnadu\/(persistence|server-config)|apps\/api/.test(content)) {
      violations.push({
        file: rel,
        rule: 'frontend-boundary',
        message: 'Frontend and API client code must not import persistence, server-config, or api.',
      });
    }
    if (isFrontendSrc && /\bfetch\s*\(/.test(content)) {
      violations.push({
        file: rel,
        rule: 'no-raw-frontend-fetch',
        message: 'Route frontend network calls through @palnadu/api-client instead of raw fetch().',
      });
    }
    if (isBackendSrc && !SERVER_ENV_ALLOWED_FILES.has(rel) && /\bprocess\.env\b/.test(content)) {
      violations.push({
        file: rel,
        rule: 'server-env-centralization',
        message: 'Read environment variables via @palnadu/server-config instead of process.env.',
      });
    }
  }
  return violations;
}

export async function validateGovernance(root: string): Promise<GovernanceViolation[]> {
  const files = await getTrackedFiles(root);
  return [
    ...(await checkFileLimits(root, files)),
    ...checkNaming(files),
    ...(await checkSecrets(root, files)),
    ...(await checkProhibitedPatterns(root, files)),
    ...(await checkCircularDependencies(root, files)),
    ...(await checkContractsSsot(root, files)),
    ...(await checkArchitectureSsot(root, files)),
  ];
}

async function runGovernanceCli(): Promise<void> {
  const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const args = process.argv.slice(2);
  if (args[0] === '--danger-report') {
    const targetRoot = args[1] ? resolve(args[1]) : repositoryRoot;
    const [baseline, violations] = await Promise.all([
      loadLineBudgetBaseline(targetRoot),
      validateGovernance(targetRoot),
    ]);
    console.log(
      JSON.stringify({
        limits: LINE_BUDGET_LIMITS,
        zeroBaselineLocked: ZERO_BASELINE_LOCKED,
        exceptionCount: JUSTIFIED_FILE_SIZE_EXCEPTIONS.size,
        baseline,
        violations,
      }),
    );
    return;
  }

  const violations = await validateGovernance(repositoryRoot);
  if (violations.length > 0) {
    console.error(`Found ${violations.length} engineering governance violation(s):`);
    for (const v of violations) console.error(`  - [${v.rule}] ${v.file}: ${v.message}`);
    process.exit(1);
  }
  console.info('Engineering governance checks passed successfully.');
}

const scriptPath = process.argv[1] === undefined ? '' : resolve(process.argv[1]);
if (scriptPath === fileURLToPath(import.meta.url)) {
  void runGovernanceCli().catch((err: unknown) => {
    console.error(err);
    process.exit(1);
  });
}
