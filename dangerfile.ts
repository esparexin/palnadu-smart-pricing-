import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

declare const danger: {
  git: {
    modified_files: string[];
    created_files: string[];
    deleted_files: string[];
  };
};
declare function fail(message: string): void;
declare function warn(message: string): void;
declare function markdown(message: string): void;
declare function schedule(task: Promise<unknown> | (() => Promise<unknown>)): void;

interface GovernanceReport {
  limits: {
    pageShell: number;
    customHook: number;
    uiComponent: number;
    backendHandler: number;
    defaultSource: number;
  };
  zeroBaselineLocked: boolean;
  exceptionCount: number;
  baseline: {
    locked: boolean;
    maxBaselineCount: number;
    violations: unknown[];
  };
  violations: Array<{ file: string; rule: string; message: string }>;
}

const PROTECTED_GOVERNANCE_PATHS = [
  /^scripts\/governance-/,
  /^scripts\/check-governance\.ts$/,
  /^scripts\/release-gate/,
  /^scripts\/db-(?:migrate|ready)\.ts$/,
  /^packages\/persistence\/src\/migration-/,
  /^render\.yaml$/,
  /^check-line-budget\.sh$/,
  /^dangerfile\.ts$/,
  /^knip\.json$/,
  /^\.jscpd\.json$/,
  /^\.github\/CODEOWNERS$/,
  /^\.github\/workflows\//,
];

function checkReleaseConfigInvariants(root: string): void {
  const renderPath = resolve(root, 'render.yaml');
  if (existsSync(renderPath)) {
    const renderYaml = readFileSync(renderPath, 'utf8');
    if (!/^\s*autoDeploy:\s*false\b/m.test(renderYaml)) {
      fail(
        'render.yaml must preserve `autoDeploy: false` to prevent automatic incompatible deploys.',
      );
    }
    if (!/^\s*healthCheckPath:\s*\/api\/v1\/ready\b/m.test(renderYaml)) {
      fail(
        'render.yaml must preserve `healthCheckPath: /api/v1/ready` for schema-aware readiness.',
      );
    }
  }

  const persistencePkgPath = resolve(root, 'packages/persistence/package.json');
  if (existsSync(persistencePkgPath)) {
    const pkg = JSON.parse(readFileSync(persistencePkgPath, 'utf8')) as {
      scripts?: Record<string, string>;
    };
    if (!pkg.scripts?.['db:migrate']?.includes('db-migrate.ts')) {
      fail(
        'packages/persistence/package.json `db:migrate` must route through controlled scripts/db-migrate.ts.',
      );
    }
  }
}

export async function runDangerPrGovernance(root = process.cwd()): Promise<void> {
  const governanceScript = resolve(process.cwd(), 'scripts/check-governance.ts');
  const { stdout } = await execFileAsync(process.execPath, [
    governanceScript,
    '--danger-report',
    root,
  ]);
  const report = JSON.parse(stdout) as GovernanceReport;

  if (
    !report.zeroBaselineLocked ||
    !report.baseline.locked ||
    report.baseline.violations.length > 0 ||
    report.baseline.maxBaselineCount > 0
  ) {
    fail(
      'Zero-Baseline Permanent Lock was weakened or non-empty baseline entries were added in scripts/governance-baseline.json.',
    );
  }
  if (report.exceptionCount > 0) {
    fail('Temporary line-budget exceptions are disallowed under Zero-Baseline Permanent Lock.');
  }

  checkReleaseConfigInvariants(root);

  for (const v of report.violations) {
    fail(`[${v.rule}] \`${v.file}\`: ${v.message}`);
  }

  const changedFiles = [
    ...danger.git.created_files,
    ...danger.git.modified_files,
    ...danger.git.deleted_files,
  ];
  const touchedGovernance = changedFiles.filter((file) =>
    PROTECTED_GOVERNANCE_PATHS.some((re) => re.test(file)),
  );
  if (touchedGovernance.length > 0) {
    warn(
      `Governance or release-gate configuration files modified (${touchedGovernance.join(', ')}). Independent CODEOWNER review is required.`,
    );
  }

  markdown(
    [
      '### Engineering Governance Summary',
      `- Page Shells: <= ${report.limits.pageShell} lines`,
      `- Custom Hooks: <= ${report.limits.customHook} lines`,
      `- UI Components: <= ${report.limits.uiComponent} lines`,
      `- Backend Handlers: <= ${report.limits.backendHandler} lines`,
      `- Other Governed Source Files: <= ${report.limits.defaultSource} lines`,
      `- Zero-Baseline Permanent Lock: ${report.baseline.locked ? 'ENABLED (0 baseline violations)' : 'UNLOCKED'}`,
      `- Governance Violations: ${report.violations.length}`,
    ].join('\n'),
  );
}

if (typeof danger !== 'undefined') {
  if (typeof schedule === 'function') {
    schedule(runDangerPrGovernance());
  } else {
    void runDangerPrGovernance();
  }
}
