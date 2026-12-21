import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  classifyGovernedFile,
  countLines,
  isTestOrDeclarationFile,
  JUSTIFIED_FILE_SIZE_EXCEPTIONS,
  ZERO_BASELINE_LOCKED,
  type FileBudgetCategory,
  type GovernanceViolation,
} from './governance-policy.ts';

export interface MeasuredBudgetViolation {
  file: string;
  category: FileBudgetCategory;
  lines: number;
  limit: number;
}

export interface LineBudgetBaseline {
  locked: boolean;
  maxBaselineCount: number;
  violations: MeasuredBudgetViolation[];
}

export async function measureBudgetViolations(
  root: string,
  files: string[],
): Promise<MeasuredBudgetViolation[]> {
  const overages: MeasuredBudgetViolation[] = [];
  for (const rel of files) {
    if (isTestOrDeclarationFile(rel)) continue;
    const content = await readFile(join(root, rel), 'utf8');
    const lines = countLines(content);
    const { category, limit } = classifyGovernedFile(rel, content);
    if (lines > limit) {
      overages.push({ file: rel, category, lines, limit });
    }
  }
  return overages;
}

export async function loadLineBudgetBaseline(root: string): Promise<LineBudgetBaseline> {
  const baselinePath = join(root, 'scripts/governance-baseline.json');
  try {
    const raw = await readFile(baselinePath, 'utf8');
    return JSON.parse(raw) as LineBudgetBaseline;
  } catch (err: unknown) {
    if (typeof err === 'object' && err !== null && 'code' in err && err.code === 'ENOENT') {
      return { locked: ZERO_BASELINE_LOCKED, maxBaselineCount: 0, violations: [] };
    }
    throw err;
  }
}

export function evaluateRatchet(
  measured: readonly MeasuredBudgetViolation[],
  baseline: LineBudgetBaseline,
  exceptions: ReadonlyMap<string, string> = JUSTIFIED_FILE_SIZE_EXCEPTIONS,
  enforceLock: boolean = ZERO_BASELINE_LOCKED,
): GovernanceViolation[] {
  const errors: GovernanceViolation[] = [];

  if (exceptions.size > 0) {
    for (const [file, reason] of exceptions.entries()) {
      errors.push({
        file,
        rule: 'unjustified-exception',
        message: `Unapproved line-budget exception ("${reason}") is prohibited.`,
      });
    }
  }

  const effectiveLocked = enforceLock || baseline.locked;
  if (effectiveLocked) {
    if (baseline.violations.length > 0 || baseline.maxBaselineCount > 0) {
      errors.push({
        file: 'scripts/governance-baseline.json',
        rule: 'zero-baseline-lock',
        message: 'Zero-Baseline Permanent Lock forbids non-empty baseline entries or nonzero cap.',
      });
    }
    for (const item of measured) {
      errors.push({
        file: item.file,
        rule: 'max-file-lines',
        message: `[${item.category}] exceeds ${item.limit} lines (${item.lines} lines).`,
      });
    }
    return errors;
  }

  if (baseline.violations.length > baseline.maxBaselineCount) {
    errors.push({
      file: 'scripts/governance-baseline.json',
      rule: 'ratchet-baseline-growth',
      message: `Baseline violation count (${baseline.violations.length}) exceeds cap (${baseline.maxBaselineCount}).`,
    });
  }

  const baselineMap = new Map(baseline.violations.map((v) => [v.file, v]));
  for (const item of measured) {
    const prev = baselineMap.get(item.file);
    if (!prev) {
      errors.push({
        file: item.file,
        rule: 'ratchet-new-violation',
        message: `New [${item.category}] violation (${item.lines} > ${item.limit} lines) rejected by ratchet.`,
      });
    } else if (item.lines > prev.lines) {
      errors.push({
        file: item.file,
        rule: 'ratchet-worsened',
        message: `Existing violation worsened from ${prev.lines} to ${item.lines} lines (limit ${item.limit}).`,
      });
    }
  }

  return errors;
}
