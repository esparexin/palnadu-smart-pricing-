import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveNextDistDir } from '../packages/ui/src/next-config.ts';
import { formatDbTargetSummary, isPooledDatabaseUrl } from './db-ready.ts';
import { parseDevCliArgs } from './dev/config.ts';
import { ensureContractsBuilt, runWithFileLock } from './ensure-contracts-built.ts';

describe('local dev and build lifecycle safeguards', () => {
  it('isolates Next.js distDir across dev, production build, and UI verification', () => {
    const prev = process.env.NEXT_DIST_DIR;
    try {
      delete process.env.NEXT_DIST_DIR;
      expect(resolveNextDistDir('phase-development-server')).toBe('.next-dev');
      expect(resolveNextDistDir('phase-production-build')).toBe('.next');
      expect(resolveNextDistDir('phase-production-server')).toBe('.next');

      process.env.NEXT_DIST_DIR = '.next-verify';
      expect(resolveNextDistDir('phase-production-build')).toBe('.next-verify');
      expect(resolveNextDistDir('phase-development-server')).toBe('.next-verify');
    } finally {
      if (prev === undefined) delete process.env.NEXT_DIST_DIR;
      else process.env.NEXT_DIST_DIR = prev;
    }
  });

  it('skips redundant contracts rebuild when PALNADU_CONTRACTS_BUILT=1', () => {
    expect(ensureContractsBuilt(process.cwd(), { PALNADU_CONTRACTS_BUILT: '1' })).toBe(false);
  });

  it('serializes critical sections via file lock and cleans up lock directory', () => {
    const dir = mkdtempSync(join(tmpdir(), 'palnadu-lock-test-'));
    const lockDir = join(dir, 'contracts.lock');
    try {
      const value = runWithFileLock(lockDir, () => 42);
      expect(value).toBe(42);
      const second = runWithFileLock(lockDir, () => 'ok');
      expect(second).toBe('ok');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('detects pooled database URLs and redacts credentials in summaries', () => {
    expect(isPooledDatabaseUrl('postgres://user:secret@pooled.db.prisma.io:5432/postgres')).toBe(
      true,
    );
    expect(isPooledDatabaseUrl('postgres://user:secret@localhost:5432/db?pgbouncer=true')).toBe(
      true,
    );
    expect(isPooledDatabaseUrl('postgres://user:secret@127.0.0.1:5432/palnadu')).toBe(false);

    const summary = formatDbTargetSummary(
      'postgres://admin:supersecret@pooled.db.prisma.io:5432/postgres?sslmode=require',
    );
    expect(summary).toBe('pooled.db.prisma.io:5432/postgres');
    expect(summary).not.toContain('supersecret');
    expect(summary).not.toContain('admin');
  });

  it('parses dev CLI commands and app selections cleanly', () => {
    expect(parseDevCliArgs(['up'])).toEqual({
      command: 'up',
      apps: ['web'],
      detach: false,
      managed: false,
      clean: false,
    });
    expect(parseDevCliArgs(['start', '--all'])).toEqual({
      command: 'start',
      apps: ['web', 'storefront', 'admin'],
      detach: false,
      managed: false,
      clean: false,
    });
    expect(parseDevCliArgs(['up', '--apps=storefront,admin', '--detach'])).toEqual({
      command: 'up',
      apps: ['storefront', 'admin'],
      detach: true,
      managed: false,
      clean: false,
    });
    expect(() => parseDevCliArgs(['--apps=invalid'])).toThrow(/Unknown frontend app/);
  });
});
