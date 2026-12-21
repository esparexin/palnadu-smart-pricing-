import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  checkArchitectureSsot,
  checkCircularDependencies,
  checkContractsSsot,
  checkFileLimits,
  checkNaming,
  checkProhibitedPatterns,
  checkSecrets,
  evaluateRatchet,
  validateGovernance,
} from './check-governance.ts';
import { classifyGovernedFile } from './governance-policy.ts';

const temporaryRoots: string[] = [];

async function createRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'palnadu-gov-'));
  temporaryRoots.push(root);
  return root;
}

function linesOf(count: number, body = 'const x = 1;'): string {
  return Array.from({ length: count }, () => body).join('\n') + '\n';
}

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) => rm(root, { force: true, recursive: true })),
  );
});

describe('check-governance & permanent category budgets', () => {
  it('accepts an empty repository with scanned directories', async () => {
    const root = await createRoot();
    await mkdir(join(root, 'apps'), { recursive: true });
    await mkdir(join(root, 'packages'), { recursive: true });
    await mkdir(join(root, 'scripts'), { recursive: true });
    expect(await validateGovernance(root)).toEqual([]);
  });

  it('rejects 101-line page shell, 151-line hook/component, 201-line route, 250-line source and accepts exact limits', async () => {
    const root = await createRoot();
    const cases: Array<{ path: string; passLines: number; failLines: number; body?: string }> = [
      { path: 'apps/web/src/app/sample/page.tsx', passLines: 100, failLines: 101 },
      { path: 'packages/admin-features/src/hooks/use-sample.tsx', passLines: 150, failLines: 151 },
      { path: 'packages/ui/src/sample-widget.tsx', passLines: 150, failLines: 151 },
      { path: 'apps/api/src/catalogue/sample.routes.ts', passLines: 200, failLines: 201 },
      { path: 'packages/persistence/src/sample-repo.ts', passLines: 249, failLines: 250 },
      { path: 'scripts/check-governance.ts', passLines: 249, failLines: 250 },
    ];

    for (const c of cases) {
      await mkdir(join(root, c.path.split('/').slice(0, -1).join('/')), { recursive: true });
      await writeFile(join(root, c.path), linesOf(c.passLines, c.body));
      expect(await checkFileLimits(root, [c.path])).toEqual([]);

      await writeFile(join(root, c.path), linesOf(c.failLines, c.body));
      const failed = await checkFileLimits(root, [c.path]);
      expect(failed).toHaveLength(1);
      expect(failed[0].rule).toBe('max-file-lines');
    }

    const testTsxPath = 'packages/ui/src/large-component.test.tsx';
    await writeFile(join(root, testTsxPath), linesOf(300));
    expect(await checkFileLimits(root, [testTsxPath])).toEqual([]);
  });

  it('rejects classification bypass attempts via file renaming or hook/handler content', async () => {
    const root = await createRoot();
    await mkdir(join(root, 'apps/api/src/custom'), { recursive: true });
    const disguisedRoute = 'apps/api/src/custom/endpoints-helper.ts';
    await writeFile(
      join(root, disguisedRoute),
      'import type { FastifyPluginAsync } from "fastify";\nexport const r: FastifyPluginAsync = async (app) => { app.get("/x", async () => 1); };\n' +
        linesOf(202),
    );
    const routeCheck = await checkFileLimits(root, [disguisedRoute]);
    expect(routeCheck).toHaveLength(1);

    await mkdir(join(root, 'packages/storefront-features/src/utils'), { recursive: true });
    const disguisedHook = 'packages/storefront-features/src/utils/quote-hooks.tsx';
    await writeFile(
      join(root, disguisedHook),
      'export function useQuoteThing() { return 1; }\n' + linesOf(152),
    );
    expect(classifyGovernedFile(disguisedHook, 'export function useQuoteThing() {}').limit).toBe(
      150,
    );
    expect(await checkFileLimits(root, [disguisedHook])).toHaveLength(1);
  });

  it('enforces ratchet progression, prevents baseline growth/worsening, and enforces permanent zero-baseline lock', () => {
    const unlockedBaseline = {
      locked: false,
      maxBaselineCount: 1,
      violations: [
        {
          file: 'packages/ui/src/old.tsx',
          category: 'uiComponent' as const,
          lines: 165,
          limit: 150,
        },
      ],
    };
    const emptyExceptions = new Map<string, string>();

    expect(
      evaluateRatchet(
        [{ file: 'packages/ui/src/old.tsx', category: 'uiComponent', lines: 165, limit: 150 }],
        unlockedBaseline,
        emptyExceptions,
        false,
      ),
    ).toEqual([]);

    const worsened = evaluateRatchet(
      [{ file: 'packages/ui/src/old.tsx', category: 'uiComponent', lines: 166, limit: 150 }],
      unlockedBaseline,
      emptyExceptions,
      false,
    );
    expect(worsened.map((v) => v.rule)).toContain('ratchet-worsened');

    const added = evaluateRatchet(
      [{ file: 'packages/ui/src/new.tsx', category: 'uiComponent', lines: 151, limit: 150 }],
      unlockedBaseline,
      emptyExceptions,
      false,
    );
    expect(added.map((v) => v.rule)).toContain('ratchet-new-violation');

    const capGrown = evaluateRatchet(
      [],
      {
        ...unlockedBaseline,
        violations: [
          ...unlockedBaseline.violations,
          { file: 'packages/ui/src/b.tsx', category: 'uiComponent', lines: 160, limit: 150 },
        ],
      },
      emptyExceptions,
      false,
    );
    expect(capGrown.map((v) => v.rule)).toContain('ratchet-baseline-growth');

    const lockViolation = evaluateRatchet([], unlockedBaseline, emptyExceptions, true);
    expect(lockViolation.map((v) => v.rule)).toContain('zero-baseline-lock');

    const exceptionViolation = evaluateRatchet(
      [],
      { locked: true, maxBaselineCount: 0, violations: [] },
      new Map([['a.ts', 'temp']]),
      true,
    );
    expect(exceptionViolation.map((v) => v.rule)).toContain('unjustified-exception');
  });

  it('detects non-kebab-case naming and secret patterns', async () => {
    expect(
      checkNaming(['apps/api/src/BadFileName.ts', 'packages/ui/src/good-component.tsx']),
    ).toHaveLength(1);

    const root = await createRoot();
    await mkdir(join(root, 'apps/api/src'), { recursive: true });
    await writeFile(
      join(root, 'apps/api/src/secret.ts'),
      'const t = "ghp_123456789012345678901234567890123456";\n',
    );
    expect(await checkSecrets(root, ['apps/api/src/secret.ts'])).toHaveLength(1);
  });

  it('detects swallowed exceptions, dummy placeholders, and mock data in production files', async () => {
    const root = await createRoot();
    await mkdir(join(root, 'apps/api/src'), { recursive: true });
    await mkdir(join(root, 'packages/persistence/src'), { recursive: true });
    await writeFile(join(root, 'apps/api/src/swallow.ts'), 'try { a(); } catch (e) {}\n');
    await writeFile(join(root, 'apps/api/src/dummy.ts'), '// TODO: dummy code\n');
    await writeFile(
      join(root, 'packages/persistence/src/mock.ts'),
      'const mockUser = { id: "1" };\n',
    );

    const violations = await checkProhibitedPatterns(root, [
      'apps/api/src/swallow.ts',
      'apps/api/src/dummy.ts',
      'packages/persistence/src/mock.ts',
    ]);
    expect(violations.map((v) => v.rule)).toEqual([
      'no-swallowed-exceptions',
      'no-dummy-placeholders',
      'no-mock-in-production',
    ]);
  });

  it('detects circular dependencies between modules', async () => {
    const root = await createRoot();
    await mkdir(join(root, 'apps/api/src'), { recursive: true });
    await writeFile(join(root, 'apps/api/src/a.ts'), "import './b.js';\n");
    await writeFile(join(root, 'apps/api/src/b.ts'), "import './a.js';\n");
    expect(
      (await checkCircularDependencies(root, ['apps/api/src/a.ts', 'apps/api/src/b.ts'])).length,
    ).toBeGreaterThan(0);
  });

  it('enforces contracts SSOT purity, frontend boundaries, and server-config env centralization', async () => {
    const root = await createRoot();
    await mkdir(join(root, 'packages/contracts/src'), { recursive: true });
    await mkdir(join(root, 'apps/web/src'), { recursive: true });
    await mkdir(join(root, 'apps/api/src'), { recursive: true });

    await writeFile(
      join(root, 'packages/contracts/src/bad.ts'),
      "import '@palnadu/persistence';\n",
    );
    expect(await checkContractsSsot(root, ['packages/contracts/src/bad.ts'])).toHaveLength(1);

    await writeFile(
      join(root, 'apps/web/src/bad.ts'),
      "import '@palnadu/server-config';\nawait fetch('/x');\n",
    );
    await writeFile(join(root, 'apps/api/src/env.ts'), 'export const s = process.env.SECRET;\n');
    expect(
      (await checkArchitectureSsot(root, ['apps/web/src/bad.ts', 'apps/api/src/env.ts'])).map(
        (v) => v.rule,
      ),
    ).toEqual(['frontend-boundary', 'no-raw-frontend-fetch', 'server-env-centralization']);
  });
});
