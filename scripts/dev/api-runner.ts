import { spawn, type ChildProcess } from 'node:child_process';
import { join, resolve } from 'node:path';
import { API_PORT, DEV_HOST, type FrontendAppName } from './config.ts';
import { attachPrefixedOutput, resolveAllowedOrigins, type SpawnedService } from './preflight.ts';
import { terminatePidSafely } from './process-utils.ts';
import { waitForHttpReady } from './readiness.ts';

export interface ApiController {
  start: () => Promise<SpawnedService>;
  restart: () => Promise<SpawnedService>;
  stop: () => Promise<void>;
  getCurrent: () => SpawnedService | null;
}

export function createApiController(
  root: string,
  apps: FrontendAppName[],
  logsDir: string,
  managed: boolean,
  onUnexpectedExit: (code: number | null, signal: NodeJS.Signals | null) => void,
): ApiController {
  const apiCwd = resolve(root, 'apps/api');
  const apiLog = join(logsDir, 'api.log');
  const allowedOrigins = resolveAllowedOrigins(root, apps);
  let current: SpawnedService | null = null;
  let intentionallyStopping = false;

  const spawnAndWait = async (): Promise<SpawnedService> => {
    intentionallyStopping = false;
    const proc: ChildProcess = spawn(
      process.execPath,
      ['--env-file-if-exists=../../.env', 'dist/main.js'],
      {
        cwd: apiCwd,
        env: {
          ...process.env,
          HOST: DEV_HOST,
          PORT: String(API_PORT),
          ...(allowedOrigins ? { ALLOWED_ORIGINS: allowedOrigins } : {}),
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    );
    const getTail = attachPrefixedOutput(proc, 'api', apiLog, managed);
    if (!proc.pid) throw new Error('Failed to start API server');
    const svc: SpawnedService = {
      proc,
      meta: {
        name: 'api',
        pid: proc.pid,
        port: API_PORT,
        cwd: apiCwd,
        commandMarker: 'dist/main.js',
        logFile: apiLog,
      },
    };
    current = svc;
    proc.once('exit', (code, signal) => {
      if (!intentionallyStopping && current === svc) {
        onUnexpectedExit(code, signal);
      }
    });
    await waitForHttpReady(
      `http://${DEV_HOST}:${API_PORT}/api/v1/health`,
      proc,
      'apps/api',
      getTail,
    );
    return svc;
  };

  const stop = async (): Promise<void> => {
    if (!current) return;
    intentionallyStopping = true;
    const target = current;
    current = null;
    await terminatePidSafely(target.meta.pid, {
      root,
      expectedMarker: target.meta.commandMarker,
      timeoutMs: 5000,
    });
  };

  return {
    start: spawnAndWait,
    restart: async () => {
      await stop();
      return spawnAndWait();
    },
    stop,
    getCurrent: () => current,
  };
}
