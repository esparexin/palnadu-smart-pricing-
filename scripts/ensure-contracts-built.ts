import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const STALE_LOCK_MS = 120_000;
const LOCK_POLL_MS = 150;

function sleep(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

export function runWithFileLock<T>(lockDir: string, fn: () => T): T {
  const deadline = Date.now() + STALE_LOCK_MS;
  while (true) {
    try {
      mkdirSync(lockDir);
      break;
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';
      if (code !== 'EEXIST') throw error;
      try {
        const ageMs = Date.now() - statSync(lockDir).mtimeMs;
        if (ageMs > STALE_LOCK_MS) {
          rmSync(lockDir, { recursive: true, force: true });
          continue;
        }
      } catch (statError) {
        const statCode =
          typeof statError === 'object' && statError !== null && 'code' in statError
            ? statError.code
            : '';
        if (statCode === 'ENOENT') continue;
      }
      if (Date.now() > deadline) {
        throw new Error(`Timed out waiting for contracts build lock at ${lockDir}`, {
          cause: error,
        });
      }
      sleep(LOCK_POLL_MS);
    }
  }
  try {
    return fn();
  } finally {
    rmSync(lockDir, { recursive: true, force: true });
  }
}

export function ensureContractsBuilt(root: string, env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.PALNADU_CONTRACTS_BUILT === '1') {
    return false;
  }
  const lockDir = join(tmpdir(), 'palnadu-smart-pricing-contracts-build.lock');
  runWithFileLock(lockDir, () => {
    execFileSync('pnpm', ['--filter', '@palnadu/contracts', 'build'], {
      cwd: root,
      env,
      stdio: 'inherit',
    });
  });
  return true;
}

const scriptPath = process.argv[1] === undefined ? '' : resolve(process.argv[1]);
if (scriptPath === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  ensureContractsBuilt(root);
}
