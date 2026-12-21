import { loadLineBudgetBaseline } from './scripts/governance-ratchet.ts';
import {
  JUSTIFIED_FILE_SIZE_EXCEPTIONS,
  LINE_BUDGET_LIMITS,
  ZERO_BASELINE_LOCKED,
} from './scripts/governance-policy.ts';
import { validateGovernance } from './scripts/check-governance.ts';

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

const PROTECTED_GOVERNANCE_PATHS = [
  /^scripts\/governance-/,
  /^scripts\/check-governance\.ts$/,
  /^check-line-budget\.sh$/,
  /^dangerfile\.ts$/,
  /^knip\.json$/,
  /^\.jscpd\.json$/,
  /^\.github\/CODEOWNERS$/,
  /^\.github\/workflows\//,
];

export async function runDangerPrGovernance(root = process.cwd()): Promise<void> {
  const baseline = await loadLineBudgetBaseline(root);
  if (
    !ZERO_BASELINE_LOCKED ||
    !baseline.locked ||
    baseline.violations.length > 0 ||
    baseline.maxBaselineCount > 0
  ) {
    fail(
      'Zero-Baseline Permanent Lock was weakened or non-empty baseline entries were added in scripts/governance-baseline.json.',
    );
  }
  if (JUSTIFIED_FILE_SIZE_EXCEPTIONS.size > 0) {
    fail('Temporary line-budget exceptions are disallowed under Zero-Baseline Permanent Lock.');
  }

  const violations = await validateGovernance(root);
  for (const v of violations) {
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
      `Governance or CI configuration files modified (${touchedGovernance.join(', ')}). Independent CODEOWNER review is required.`,
    );
  }

  markdown(
    [
      '### Engineering Governance Summary',
      `- Page Shells: <= ${LINE_BUDGET_LIMITS.pageShell} lines`,
      `- Custom Hooks: <= ${LINE_BUDGET_LIMITS.customHook} lines`,
      `- UI Components: <= ${LINE_BUDGET_LIMITS.uiComponent} lines`,
      `- Backend Handlers: <= ${LINE_BUDGET_LIMITS.backendHandler} lines`,
      `- Other Governed Source Files: <= ${LINE_BUDGET_LIMITS.defaultSource} lines`,
      `- Zero-Baseline Permanent Lock: ${baseline.locked ? 'ENABLED (0 baseline violations)' : 'UNLOCKED'}`,
      `- Governance Violations: ${violations.length}`,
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
