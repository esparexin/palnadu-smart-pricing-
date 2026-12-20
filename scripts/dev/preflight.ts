import type { ChildProcess } from 'node:child_process';
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { FRONTEND_APPS, type FrontendAppName } from './config.ts';
import {
  getListeningPids,
  getProcessCommand,
  isWorkspaceOwnedProcess,
  terminatePidSafely,
  type ManagedServiceState,
} from './process-utils.ts';

export interface SpawnedService {
  meta: ManagedServiceState;
  proc: ChildProcess;
}

export function attachPrefixedOutput(
  proc: ChildProcess,
  label: string,
  logFile: string | undefined,
  quietConsole: boolean,
): () => string {
  let tail = '';
  const stream = logFile ? createWriteStream(logFile, { flags: 'a' }) : null;
  const append = (chunk: Buffer, target: NodeJS.WriteStream) => {
    const text = chunk.toString('utf8');
    tail = (tail + text).slice(-4000);
    if (stream) stream.write(text);
    if (!quietConsole) {
      for (const line of text.split('\n')) {
        if (line.length > 0) target.write(`[${label}] ${line}\n`);
      }
    }
  };
  proc.stdout?.on('data', (d: Buffer) => append(d, process.stdout));
  proc.stderr?.on('data', (d: Buffer) => append(d, process.stderr));
  proc.once('close', () => stream?.end());
  return () => tail;
}

export function resolveAllowedOrigins(root: string, apps: FrontendAppName[]): string | undefined {
  let existing = process.env.ALLOWED_ORIGINS?.trim() ?? '';
  if (!existing && existsSync(resolve(root, '.env'))) {
    const match = readFileSync(resolve(root, '.env'), 'utf8').match(
      /^ALLOWED_ORIGINS\s*=\s*(.+)$/m,
    );
    if (match?.[1]) existing = match[1].trim();
  }
  const origins = new Set(
    existing
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0),
  );
  for (const app of apps) {
    const port = FRONTEND_APPS[app].port;
    origins.add(`http://127.0.0.1:${port}`);
    origins.add(`http://localhost:${port}`);
  }
  return origins.size > 0 ? [...origins].join(',') : undefined;
}

export function validatePortsFree(
  root: string,
  ports: Array<{ label: string; port: number }>,
): void {
  for (const { label, port } of ports) {
    const pids = getListeningPids(port);
    if (pids.length === 0) continue;
    const pid = pids[0];
    const cmd = getProcessCommand(pid) ?? 'unknown command';
    if (isWorkspaceOwnedProcess(pid, root)) {
      throw new Error(
        `Port ${port} (${label}) is already occupied by stale workspace process PID ${pid} (${cmd}). Run "pnpm dev:recover" to clean it up safely.`,
      );
    }
    throw new Error(
      `Port ${port} (${label}) is occupied by external process PID ${pid} (${cmd}). Stop that process or free port ${port} before starting SmartQuote dev.`,
    );
  }
}

export async function stopChildren(root: string, children: SpawnedService[]): Promise<void> {
  for (const child of [...children].reverse()) {
    await terminatePidSafely(child.meta.pid, {
      root,
      expectedMarker: child.meta.commandMarker,
      timeoutMs: 5000,
    });
  }
}
