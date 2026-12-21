export type FileBudgetCategory =
  'pageShell' | 'customHook' | 'uiComponent' | 'backendHandler' | 'defaultSource';

export const LINE_BUDGET_LIMITS: Record<FileBudgetCategory, number> = {
  pageShell: 100,
  customHook: 150,
  uiComponent: 150,
  backendHandler: 200,
  defaultSource: 249,
};

export const SCANNED_DIRS = ['apps', 'packages', 'scripts'] as const;

/** Permanent Zero-Baseline Lock: repository baseline must remain 0 violations with 0 exceptions. */
export const ZERO_BASELINE_LOCKED = true;

export const JUSTIFIED_FILE_SIZE_EXCEPTIONS = new Map<string, string>();

export interface GovernanceViolation {
  file: string;
  rule: string;
  message: string;
}

export interface FileClassification {
  category: FileBudgetCategory;
  limit: number;
}

export function isTestOrDeclarationFile(rel: string): boolean {
  return (
    rel.endsWith('.test.ts') ||
    rel.endsWith('.test.tsx') ||
    rel.endsWith('.db.test.ts') ||
    rel.endsWith('.d.ts')
  );
}

export function countLines(content: string): number {
  if (content.length === 0) return 0;
  return content.replace(/\r?\n$/, '').split('\n').length;
}

function isPageShellPath(rel: string): boolean {
  return /^apps\/[^/]+\/src\/app\/(?:.+\/)?(?:page|layout)\.tsx$/.test(rel);
}

function isCustomHookFile(rel: string, content?: string): boolean {
  if (/(?:^|\/)use-[^/]+\.tsx?$/.test(rel)) return true;
  if (/^packages\/[^/]+\/src\/hooks\/.+\.tsx?$/.test(rel) && !/-helpers\.ts$/.test(rel)) {
    return true;
  }
  if (
    content &&
    /(?:^|\/)[^/]*hook[^/]*\.tsx?$/i.test(rel) &&
    /\bexport\s+(?:async\s+)?function\s+use[A-Z]\w*/.test(content)
  ) {
    return true;
  }
  return false;
}

function isUiComponentPath(rel: string): boolean {
  return (
    /^packages\/ui\/src\/.+\.tsx$/.test(rel) ||
    /^packages\/[^/]+\/src\/components\/.+\.tsx$/.test(rel) ||
    /^apps\/[^/]+\/src\/components\/.+\.tsx$/.test(rel)
  );
}

function isBackendHandlerFile(rel: string, content?: string): boolean {
  if (/^apps\/api\/src\/.+\.routes\.ts$/.test(rel)) return true;
  if (
    content &&
    /^apps\/api\/src\/.+\.ts$/.test(rel) &&
    rel !== 'apps/api/src/server.ts' &&
    rel !== 'apps/api/src/auth/auth.plugin.ts' &&
    /\bFastifyPluginAsync\b/.test(content) &&
    /\b(?:app|rawApp)\.(?:get|post|put|patch|delete)\s*\(/.test(content)
  ) {
    return true;
  }
  return false;
}

/** Deterministic classifier where the most restrictive applicable category limit wins. */
export function classifyGovernedFile(rel: string, content?: string): FileClassification {
  const candidates: FileClassification[] = [
    { category: 'defaultSource', limit: LINE_BUDGET_LIMITS.defaultSource },
  ];
  if (isPageShellPath(rel)) {
    candidates.push({ category: 'pageShell', limit: LINE_BUDGET_LIMITS.pageShell });
  }
  if (isCustomHookFile(rel, content)) {
    candidates.push({ category: 'customHook', limit: LINE_BUDGET_LIMITS.customHook });
  }
  if (isUiComponentPath(rel)) {
    candidates.push({ category: 'uiComponent', limit: LINE_BUDGET_LIMITS.uiComponent });
  }
  if (isBackendHandlerFile(rel, content)) {
    candidates.push({ category: 'backendHandler', limit: LINE_BUDGET_LIMITS.backendHandler });
  }
  return candidates.reduce((best, curr) => (curr.limit < best.limit ? curr : best));
}
