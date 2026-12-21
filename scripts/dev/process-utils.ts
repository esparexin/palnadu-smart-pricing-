import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { getDevLockDir, getDevStateFile, type FrontendAppName } from './config.ts';

export interface ManagedServiceState {
  name: string;
  pid: number;
  port?: number;
  cwd: string;
  commandMarker: string;
  logFile?: string;
}

export interface DevRuntimeState {
  supervisorPid: number;
  startedAt: string;
  ready: boolean;
  apps: FrontendAppName[];
  services: ManagedServiceState[];
}

export function isPidAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function getProcessCommand(pid: number): string | null {
  try {
    const out = execFileSync('ps', ['-p', String(pid), '-o', 'command='], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out.length > 0 ? out : null;
  } catch {
    return null;
  }
}

export function getProcessParentPid(pid: number): number | null {
  try {
    const out = execFileSync('ps', ['-p', String(pid), '-o', 'ppid='], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    const parsed = Number.parseInt(out, 10);
    return Number.isInteger(parsed) && parsed > 1 ? parsed : null;
  } catch {
    return null;
  }
}

export function getProcessCwd(pid: number): string | null {
  try {
    const out = execFileSync('lsof', ['-p', String(pid), '-a', '-d', 'cwd', '-Fn'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    for (const line of out.split('\n')) {
      if (line.startsWith('n')) {
        return line.slice(1).trim();
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function getListeningPids(port: number): number[] {
  try {
    const out = execFileSync('lsof', ['-tiTCP:' + String(port), '-sTCP:LISTEN'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out
      .split('\n')
      .map((line) => Number.parseInt(line.trim(), 10))
      .filter((n) => Number.isInteger(n) && n > 0);
  } catch {
    return [];
  }
}

export function isWorkspaceOwnedProcess(pid: number, root: string): boolean {
  const cwd = getProcessCwd(pid);
  if (cwd && (cwd === root || cwd.startsWith(`${root}/`))) {
    return true;
  }
  const cmd = getProcessCommand(pid);
  return Boolean(cmd && cmd.includes(root));
}

export async function terminatePidSafely(
  pid: number,
  options: { root: string; expectedMarker?: string; timeoutMs?: number },
): Promise<'not_running' | 'stopped' | 'killed' | 'unowned'> {
  if (!isPidAlive(pid)) return 'not_running';
  const cmd = getProcessCommand(pid);
  if (options.expectedMarker && cmd && !cmd.includes(options.expectedMarker)) {
    if (!isWorkspaceOwnedProcess(pid, options.root)) {
      return 'unowned';
    }
  } else if (!isWorkspaceOwnedProcess(pid, options.root)) {
    return 'unowned';
  }

  try {
    process.kill(pid, 'SIGTERM');
  } catch {
    return 'not_running';
  }

  const deadline = Date.now() + (options.timeoutMs ?? 5000);
  while (Date.now() < deadline) {
    if (!isPidAlive(pid)) return 'stopped';
    await new Promise((r) => setTimeout(r, 150));
  }

  if (isPidAlive(pid)) {
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      return 'stopped';
    }
    return 'killed';
  }
  return 'stopped';
}

export function readDevState(root: string): DevRuntimeState | null {
  const file = getDevStateFile(root);
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8')) as DevRuntimeState;
  } catch {
    return null;
  }
}

export function writeDevState(root: string, state: DevRuntimeState): void {
  const file = getDevStateFile(root);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(state, null, 2));
}

export function clearDevState(root: string): void {
  rmSync(getDevStateFile(root), { force: true });
}

export function acquireDevLock(root: string): boolean {
  const lockDir = getDevLockDir(root);
  mkdirSync(dirname(lockDir), { recursive: true });
  try {
    mkdirSync(lockDir);
    writeFileSync(`${lockDir}/pid`, String(process.pid));
    return true;
  } catch {
    const state = readDevState(root);
    if (state && isPidAlive(state.supervisorPid)) {
      return false;
    }
    try {
      const ageMs = Date.now() - statSync(lockDir).mtimeMs;
      if (ageMs < 15_000 && existsSync(`${lockDir}/pid`)) {
        const ownerPid = Number.parseInt(readFileSync(`${lockDir}/pid`, 'utf8').trim(), 10);
        if (isPidAlive(ownerPid)) return false;
      }
    } catch {
      // Stale lock vanished concurrently
    }
    rmSync(lockDir, { recursive: true, force: true });
    mkdirSync(lockDir);
    writeFileSync(`${lockDir}/pid`, String(process.pid));
    return true;
  }
}

export function releaseDevLock(root: string): void {
  rmSync(getDevLockDir(root), { recursive: true, force: true });
}
