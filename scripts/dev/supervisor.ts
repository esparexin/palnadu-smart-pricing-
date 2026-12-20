import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { checkDatabaseReadiness } from '../db-ready.ts';
import { createApiController } from './api-runner.ts';
import { API_PORT, DEV_HOST, FRONTEND_APPS, getDevLogsDir, type DevCliOptions } from './config.ts';
import {
  attachPrefixedOutput,
  stopChildren,
  validatePortsFree,
  type SpawnedService,
} from './preflight.ts';
import {
  acquireDevLock,
  clearDevState,
  isPidAlive,
  readDevState,
  releaseDevLock,
  writeDevState,
  type DevRuntimeState,
} from './process-utils.ts';
import { waitForHttpReady } from './readiness.ts';

export async function runDevSupervisor(root: string, options: DevCliOptions): Promise<void> {
  if (!existsSync(resolve(root, '.env'))) {
    throw new Error('Missing .env file. Run "cp .env.example .env" and configure DATABASE_URL.');
  }

  const existing = readDevState(root);
  if (existing && isPidAlive(existing.supervisorPid)) {
    throw new Error(
      `SmartQuote dev is already running (supervisor PID ${existing.supervisorPid}). Use "pnpm dev:status", "pnpm dev:stop", or "pnpm dev:restart".`,
    );
  }

  if (!acquireDevLock(root)) {
    throw new Error('Another SmartQuote dev supervisor is already starting or running.');
  }

  const logsDir = getDevLogsDir(root);
  mkdirSync(logsDir, { recursive: true });

  const requestedPorts = [
    { label: 'api', port: API_PORT },
    ...options.apps.map((name) => ({ label: name, port: FRONTEND_APPS[name].port })),
  ];

  const children: SpawnedService[] = [];
  let shuttingDown = false;
  let apiController: ReturnType<typeof createApiController> | null = null;

  const syncState = (ready: boolean) => {
    const apiSvc = apiController?.getCurrent();
    const services = [
      ...children.filter((c) => c.meta.name !== 'api').map((c) => c.meta),
      ...(apiSvc ? [apiSvc.meta] : []),
    ];
    const state: DevRuntimeState = {
      supervisorPid: process.pid,
      startedAt: new Date().toISOString(),
      ready,
      apps: options.apps,
      services,
    };
    writeDevState(root, state);
  };

  const shutdown = async (exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info('\n[dev] Shutting down managed services gracefully...');
    await stopChildren(
      root,
      children.filter((c) => c.meta.name !== 'api'),
    );
    await apiController?.stop();
    clearDevState(root);
    releaseDevLock(root);
    process.exit(exitCode);
  };

  process.once('SIGINT', () => void shutdown(0));
  process.once('SIGTERM', () => void shutdown(0));

  try {
    validatePortsFree(root, requestedPorts);

    console.info(
      '[dev] Building workspace packages (contracts, server-config, persistence, api)...',
    );
    execFileSync(resolve(root, 'node_modules/.bin/tsc'), ['-b', 'tsconfig.build.json'], {
      cwd: root,
      stdio: 'inherit',
    });

    const dbStatus = await checkDatabaseReadiness(root);
    console.info(
      `[dev] Database ready at ${dbStatus.targetSummary} (${dbStatus.appliedMigrations}/${dbStatus.totalMigrations} migrations applied).`,
    );
    if (dbStatus.pendingMigrations > 0) {
      console.warn(
        `[dev] Notice: ${dbStatus.pendingMigrations} pending migration(s). Run "pnpm db:migrate" separately when ready.`,
      );
    }

    const tscLog = join(logsDir, 'tsc-watch.log');
    const tscProc = spawn(
      resolve(root, 'node_modules/.bin/tsc'),
      ['-b', '--watch', '--preserveWatchOutput', 'tsconfig.build.json'],
      { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    attachPrefixedOutput(tscProc, 'tsc-watch', tscLog, options.managed);
    if (!tscProc.pid) throw new Error('Failed to start tsc --watch');
    children.push({
      proc: tscProc,
      meta: {
        name: 'tsc-watch',
        pid: tscProc.pid,
        cwd: root,
        commandMarker: 'tsconfig.build.json',
        logFile: tscLog,
      },
    });

    let sawInitialWatch = false;
    let tscLineBuffer = '';
    let restartQueue: Promise<void> = Promise.resolve();
    tscProc.stdout?.on('data', (chunk: Buffer) => {
      tscLineBuffer += chunk.toString('utf8');
      const lines = tscLineBuffer.split('\n');
      tscLineBuffer = lines.pop() ?? '';
      for (const line of lines) {
        if (!line.includes('Found 0 errors. Watching for file changes.')) continue;
        if (!sawInitialWatch) {
          sawInitialWatch = true;
          continue;
        }
        restartQueue = restartQueue.then(async () => {
          if (shuttingDown || !apiController) return;
          console.info('[dev] Shared/API package rebuild finished; reloading apps/api...');
          await apiController.restart();
          syncState(true);
          console.info('[dev] apps/api reloaded.');
        });
      }
    });

    apiController = createApiController(
      root,
      options.apps,
      logsDir,
      options.managed,
      (code, sig) => {
        if (!shuttingDown) {
          console.error(
            `[dev] API exited unexpectedly (code=${code ?? 'null'}, signal=${sig ?? 'none'}).`,
          );
          void shutdown(1);
        }
      },
    );

    console.info(
      `[dev] Waiting for API readiness on http://${DEV_HOST}:${API_PORT}/api/v1/health...`,
    );
    await apiController.start();

    for (const appName of options.apps) {
      const spec = FRONTEND_APPS[appName];
      const appCwd = resolve(root, spec.dir);
      const appLog = join(logsDir, `${appName}.log`);
      const nextBin = resolve(appCwd, 'node_modules/.bin/next');
      const nextProc = spawn(nextBin, ['dev', '-H', DEV_HOST, '-p', String(spec.port)], {
        cwd: appCwd,
        env: {
          ...process.env,
          NODE_ENV: 'development',
          PORT: String(spec.port),
          API_INTERNAL_URL: `http://${DEV_HOST}:${API_PORT}`,
          NEXT_PUBLIC_API_URL: '',
          PUBLIC_APP_URL: `http://${DEV_HOST}:${spec.port}`,
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      const getAppTail = attachPrefixedOutput(nextProc, appName, appLog, options.managed);
      if (!nextProc.pid) throw new Error(`Failed to start ${spec.dir}`);
      children.push({
        proc: nextProc,
        meta: {
          name: appName,
          pid: nextProc.pid,
          port: spec.port,
          cwd: appCwd,
          commandMarker: 'next',
          logFile: appLog,
        },
      });
      console.info(`[dev] Waiting for ${appName} dev server on http://${DEV_HOST}:${spec.port}...`);
      await waitForHttpReady(
        `http://${DEV_HOST}:${spec.port}`,
        nextProc,
        spec.dir,
        getAppTail,
        60_000,
      );
    }

    syncState(true);

    for (const child of children) {
      child.proc.once('exit', (code, signal) => {
        if (!shuttingDown) {
          console.error(
            `[dev] Service "${child.meta.name}" exited unexpectedly (code=${code ?? 'null'}, signal=${signal ?? 'none'}).`,
          );
          void shutdown(1);
        }
      });
    }

    console.info('[dev] Environment ready:');
    console.info(`  API: http://${DEV_HOST}:${API_PORT}`);
    for (const appName of options.apps) {
      const spec = FRONTEND_APPS[appName];
      console.info(`  ${appName}: http://${DEV_HOST}:${spec.port} (distDir: .next-dev)`);
    }
    await new Promise<void>(() => {
      // Supervisor remains active until SIGINT/SIGTERM or unexpected child exit
    });
  } catch (error) {
    await stopChildren(
      root,
      children.filter((c) => c.meta.name !== 'api'),
    );
    await apiController?.stop();
    clearDevState(root);
    releaseDevLock(root);
    throw error;
  }
}
