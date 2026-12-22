import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runDangerPrGovernance } from '../dangerfile.ts';

const temporaryRoots: string[] = [];

async function setupRoot(baselineJson: string): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'palnadu-danger-'));
  temporaryRoots.push(root);
  await mkdir(join(root, 'apps'), { recursive: true });
  await mkdir(join(root, 'packages'), { recursive: true });
  await mkdir(join(root, 'scripts'), { recursive: true });
  await writeFile(join(root, 'scripts/governance-baseline.json'), baselineJson);
  return root;
}

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all(temporaryRoots.splice(0).map((r) => rm(r, { force: true, recursive: true })));
});

describe('dangerfile PR governance enforcement', () => {
  it('passes and posts summary when baseline is locked cleanly with zero violations', async () => {
    const root = await setupRoot(
      JSON.stringify({ locked: true, maxBaselineCount: 0, violations: [] }),
    );
    const fails: string[] = [];
    const warns: string[] = [];
    const notes: string[] = [];
    vi.stubGlobal('fail', (m: string) => fails.push(m));
    vi.stubGlobal('warn', (m: string) => warns.push(m));
    vi.stubGlobal('markdown', (m: string) => notes.push(m));
    vi.stubGlobal('danger', {
      git: { created_files: [], modified_files: ['apps/web/src/page.tsx'], deleted_files: [] },
    });

    await runDangerPrGovernance(root);
    expect(fails).toEqual([]);
    expect(warns).toEqual([]);
    expect(notes.join('\n')).toContain('Zero-Baseline Permanent Lock: ENABLED');
  });

  it('fails PR when governance baseline is unlocked/tampered or files violate limits, and warns on protected edits', async () => {
    const root = await setupRoot(
      JSON.stringify({
        locked: false,
        maxBaselineCount: 1,
        violations: [
          { file: 'packages/ui/src/a.tsx', category: 'uiComponent', lines: 160, limit: 150 },
        ],
      }),
    );
    await mkdir(join(root, 'apps/web/src/app/demo'), { recursive: true });
    await mkdir(join(root, 'packages/persistence'), { recursive: true });
    await writeFile(
      join(root, 'render.yaml'),
      'services:\n  - type: web\n    autoDeploy: true\n    healthCheckPath: /api/v1/health\n',
    );
    await writeFile(
      join(root, 'packages/persistence/package.json'),
      JSON.stringify({ scripts: { 'db:migrate': 'drizzle-kit migrate' } }),
    );
    await writeFile(
      join(root, 'apps/web/src/app/demo/page.tsx'),
      Array.from({ length: 101 }, () => 'export default function P() { return null; }').join('\n') +
        '\n',
    );
    const fails: string[] = [];
    const warns: string[] = [];
    vi.stubGlobal('fail', (m: string) => fails.push(m));
    vi.stubGlobal('warn', (m: string) => warns.push(m));
    vi.stubGlobal('markdown', () => undefined);
    vi.stubGlobal('danger', {
      git: {
        created_files: [],
        modified_files: ['scripts/governance-policy.ts', 'render.yaml'],
        deleted_files: [],
      },
    });

    await runDangerPrGovernance(root);
    expect(fails.some((m) => m.includes('Zero-Baseline Permanent Lock'))).toBe(true);
    expect(fails.some((m) => m.includes('page.tsx'))).toBe(true);
    expect(fails.some((m) => m.includes('autoDeploy: false'))).toBe(true);
    expect(fails.some((m) => m.includes('/api/v1/ready'))).toBe(true);
    expect(fails.some((m) => m.includes('db-migrate.ts'))).toBe(true);
    expect(warns).toHaveLength(1);
  });
});
