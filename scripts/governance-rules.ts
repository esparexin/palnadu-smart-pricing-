import { readFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { isTestOrDeclarationFile, type GovernanceViolation } from './governance-policy.ts';

export function checkNaming(files: string[]): GovernanceViolation[] {
  const violations: GovernanceViolation[] = [];
  const pattern = /^[a-z0-9]+([.-][a-z0-9]+)*\.(ts|tsx|js|mjs)$/;
  for (const rel of files) {
    const name = rel.split('/').pop() ?? '';
    if (!pattern.test(name)) {
      violations.push({
        file: rel,
        rule: 'file-naming',
        message: `File "${name}" must follow lowercase kebab-case/dot-delimited naming.`,
      });
    }
  }
  return violations;
}

export async function checkSecrets(root: string, files: string[]): Promise<GovernanceViolation[]> {
  const violations: GovernanceViolation[] = [];
  const patterns = [
    { name: 'Private Key', re: /-----BEGIN (?:[A-Z ]+)?PRIVATE KEY-----/ },
    { name: 'AWS Access Key', re: /\bAKIA[0-9A-Z]{16}\b/ },
    { name: 'GitHub Token', re: /\b(ghp|gho)_[a-zA-Z0-9]{36}\b/ },
    { name: 'GitHub PAT', re: /\bgithub_pat_[a-zA-Z0-9_]{82}\b/ },
  ];
  for (const rel of files) {
    if (isTestOrDeclarationFile(rel)) continue;
    const content = await readFile(join(root, rel), 'utf8');
    for (const p of patterns) {
      if (p.re.test(content)) {
        violations.push({
          file: rel,
          rule: 'secret-scan',
          message: `Detected potential secret matching pattern: ${p.name}`,
        });
      }
    }
  }
  return violations;
}

export async function checkProhibitedPatterns(
  root: string,
  files: string[],
): Promise<GovernanceViolation[]> {
  const violations: GovernanceViolation[] = [];
  const emptyCatch = /catch\s*(?:\([^)]*\))?\s*\{\s*\}/;
  const dummyPlaceholder = new RegExp(
    '\\b(TODO|FIXME):\\s*(?:dummy|fake|placeholder|alien|zombie|dead|legacy|culprit)\\b',
    'i',
  );
  const forbiddenMockPattern = new RegExp('\\bconst\\s+' + 'mock[A-Z]\\w+\\s*=');

  for (const rel of files) {
    if (isTestOrDeclarationFile(rel)) continue;
    const content = await readFile(join(root, rel), 'utf8');
    if (emptyCatch.test(content)) {
      violations.push({
        file: rel,
        rule: 'no-swallowed-exceptions',
        message: 'Empty catch block detected (swallowed exception).',
      });
    }
    if (dummyPlaceholder.test(content)) {
      violations.push({
        file: rel,
        rule: 'no-dummy-placeholders',
        message: 'Detected dummy/fake placeholder in production code.',
      });
    }
    if (forbiddenMockPattern.test(content)) {
      violations.push({
        file: rel,
        rule: 'no-mock-in-production',
        message: 'Detected mock data assignment in production source file.',
      });
    }
  }
  return violations;
}

export async function checkCircularDependencies(
  root: string,
  files: string[],
): Promise<GovernanceViolation[]> {
  const violations: GovernanceViolation[] = [];
  const fileSet = new Set(files);
  const graph = new Map<string, string[]>();

  for (const rel of files) {
    const content = await readFile(join(root, rel), 'utf8');
    const importRegex = /(?:import|from)\s+['"](\.[^'"]+)['"]/g;
    const deps: string[] = [];
    let match: RegExpExecArray | null;

    while ((match = importRegex.exec(content)) !== null) {
      const dir = dirname(join(root, rel));
      const base = relative(root, resolve(dir, match[1])).replace(/\.jsx?$/, '');
      const matchCandidate = [
        `${base}.ts`,
        `${base}.tsx`,
        `${base}/index.ts`,
        `${base}/index.tsx`,
        base,
      ].find((c) => fileSet.has(c));
      deps.push(matchCandidate ?? `${base}.ts`);
    }
    graph.set(rel, deps);
  }

  const visited = new Set<string>();
  const inStack = new Set<string>();

  function dfs(node: string, path: string[]): boolean {
    visited.add(node);
    inStack.add(node);
    try {
      for (const dep of graph.get(node) ?? []) {
        if (!visited.has(dep)) {
          if (dfs(dep, [...path, dep])) return true;
        } else if (inStack.has(dep)) {
          violations.push({
            file: node,
            rule: 'circular-dependency',
            message: `Circular dependency detected: ${[...path, dep].join(' -> ')}`,
          });
          return true;
        }
      }
      return false;
    } finally {
      inStack.delete(node);
    }
  }

  for (const file of files) {
    if (!visited.has(file)) dfs(file, [file]);
  }
  return violations;
}
