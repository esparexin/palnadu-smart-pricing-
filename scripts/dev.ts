import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, openSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkDatabaseReadiness } from './db-ready.ts';
import {
  ALL_FRONTEND_APP_NAMES,
  API_PORT,
  DEV_HOST,
  FRONTEND_APPS,
  getDevLogsDir,
  getDevStateDir,
  parseDevCliArgs,
  type DevCliOptions,
  type FrontendAppName,
} from './dev/config.ts';
import {
  clearDevState,
  getListeningPids,
  getProcessCommand,
  getProcessParentPid,
  isPidAlive,
  isWorkspaceOwnedProcess,
  readDevState,
  releaseDevLock,
  terminatePidSafely,
} from './dev/process-utils.ts';
import { checkHttpStatus } from './dev/readiness.ts';
import { runDevSupervisor } from './dev/supervisor.ts';

async function startDetached(root: string, options: DevCliOptions): Promise<void> {
  const existing = readDevState(root);
  if (existing && isPidAlive(existing.supervisorPid)) {
    console.info(
      `[dev] Already running (supervisor PID ${existing.supervisorPid}). Run "pnpm dev:status" for details.`,
    );
    return;
  }
  const logsDir = getDevLogsDir(root);
  mkdirSync(logsDir, { recursive: true });
  const supervisorLog = join(logsDir, 'supervisor.log');
  rmSync(supervisorLog, { force: true });
  const logFd = openSync(supervisorLog, 'a');
  const args = [
    resolve(root, 'scripts/dev.ts'),
    'up',
    '--managed',
    `--apps=${options.apps.join(',')}`,
  ];
  const child = spawn(process.execPath, args, {
    cwd: root,
    detached: true,
    stdio: ['ignore', logFd, logFd],
  });
  child.unref();

  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline) {
    const state = readDevState(root);
    if (state?.ready && isPidAlive(state.supervisorPid)) {
      console.info(`[dev] Started in background (supervisor PID ${state.supervisorPid}).`);
      console.info(`  API: http://${DEV_HOST}:${API_PORT}`);
      for (const app of state.apps) {
        console.info(`  ${app}: http://${DEV_HOST}:${FRONTEND_APPS[app].port}`);
      }
      console.info(`  Logs: ${logsDir}`);
      return;
    }
    if (child.exitCode !== null || (child.pid && !isPidAlive(child.pid))) {
      const logTail = existsSync(supervisorLog)
        ? readFileSync(supervisorLog, 'utf8').slice(-3000)
        : '';
      throw new Error(`Dev startup failed.\n${logTail}`);
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for background dev startup. Check ${supervisorLog}`);
}

async function stopDev(root: string): Promise<FrontendAppName[] | null> {
  const state = readDevState(root);
  if (!state) {
    console.info('[dev] No managed dev session found.');
    return null;
  }
  const previousApps = state.apps;
  for (const svc of [...state.services].reverse()) {
    await terminatePidSafely(svc.pid, {
      root,
      expectedMarker: svc.commandMarker,
      timeoutMs: 5000,
    });
  }
  if (isPidAlive(state.supervisorPid)) {
    await terminatePidSafely(state.supervisorPid, {
      root,
      expectedMarker: 'scripts/dev.ts',
      timeoutMs: 5000,
    });
  }
  clearDevState(root);
  releaseDevLock(root);
  console.info('[dev] Managed dev environment stopped cleanly.');
  return previousApps;
}

async function printStatus(root: string): Promise<void> {
  const state = readDevState(root);
  const supervisorAlive = state ? isPidAlive(state.supervisorPid) : false;
  console.info(
    `[dev:status] Managed supervisor: ${
      state ? (supervisorAlive ? `running (PID ${state.supervisorPid})` : 'stale state') : 'stopped'
    }`,
  );
  const apiHealth = await checkHttpStatus(`http://${DEV_HOST}:${API_PORT}/api/v1/health`);
  const apiReady = await checkHttpStatus(`http://${DEV_HOST}:${API_PORT}/api/v1/ready`);
  console.info(
    `  api (:${API_PORT}): health=${apiHealth.status ?? 'down'} ready=${apiReady.status ?? 'down'}`,
  );
  for (const name of ALL_FRONTEND_APP_NAMES) {
    const spec = FRONTEND_APPS[name];
    const res = await checkHttpStatus(`http://${DEV_HOST}:${spec.port}`);
    const pids = getListeningPids(spec.port);
    console.info(
      `  ${name} (:${spec.port}): http=${res.status ?? 'down'} pids=${pids.join(',') || 'none'}`,
    );
  }
  try {
    const db = await checkDatabaseReadiness(root);
    console.info(
      `  database: ok (${db.targetSummary}, ${db.appliedMigrations}/${db.totalMigrations} migrations)`,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.info(`  database: error (${message})`);
  }
}

async function recoverDev(root: string, options: DevCliOptions): Promise<void> {
  console.info('[dev:recover] Stopping managed processes and checking dev ports...');
  await stopDev(root);

  const portsToCheck = [
    API_PORT,
    ...ALL_FRONTEND_APP_NAMES.map((name) => FRONTEND_APPS[name].port),
  ];
  for (const port of portsToCheck) {
    for (const pid of getListeningPids(port)) {
      if (!isWorkspaceOwnedProcess(pid, root)) {
        const cmd = getProcessCommand(pid) ?? 'unknown';
        throw new Error(
          `Refusing to terminate non-workspace process PID ${pid} on port ${port} (${cmd}).`,
        );
      }
      const ppid = getProcessParentPid(pid);
      console.info(`[dev:recover] Stopping stale workspace PID ${pid} on port ${port}...`);
      await terminatePidSafely(pid, { root, timeoutMs: 5000 });
      if (ppid && isWorkspaceOwnedProcess(ppid, root)) {
        await terminatePidSafely(ppid, { root, timeoutMs: 3000 });
      }
    }
  }

  rmSync(getDevStateDir(root), { recursive: true, force: true });
  for (const name of ALL_FRONTEND_APP_NAMES) {
    const devCache = resolve(root, FRONTEND_APPS[name].dir, '.next-dev');
    if (existsSync(devCache)) {
      rmSync(devCache, { recursive: true, force: true });
      console.info(`[dev:recover] Cleared ${FRONTEND_APPS[name].dir}/.next-dev`);
    }
    if (options.clean) {
      const prodCache = resolve(root, FRONTEND_APPS[name].dir, '.next');
      const verifyCache = resolve(root, FRONTEND_APPS[name].dir, '.next-verify');
      rmSync(prodCache, { recursive: true, force: true });
      rmSync(verifyCache, { recursive: true, force: true });
    }
  }

  console.info('[dev:recover] Rebuilding shared workspace packages...');
  execFileSync(resolve(root, 'node_modules/.bin/tsc'), ['-b', 'tsconfig.build.json'], {
    cwd: root,
    stdio: 'inherit',
  });
  const db = await checkDatabaseReadiness(root);
  console.info(
    `[dev:recover] Complete. Database ready (${db.targetSummary}). Run "pnpm dev" or "pnpm dev:start".`,
  );
}

const scriptPath = process.argv[1] === undefined ? '' : resolve(process.argv[1]);
if (scriptPath === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const options = parseDevCliArgs(process.argv.slice(2));
  try {
    if (options.command === 'up') {
      if (options.detach) await startDetached(root, options);
      else await runDevSupervisor(root, options);
    } else if (options.command === 'start') {
      await startDetached(root, options);
    } else if (options.command === 'stop') {
      await stopDev(root);
    } else if (options.command === 'restart') {
      const prevApps = await stopDev(root);
      const explicitApps = process.argv.some((a) => a === '--all' || a.startsWith('--apps='));
      await startDetached(root, {
        ...options,
        apps: explicitApps ? options.apps : (prevApps ?? options.apps),
      });
    } else if (options.command === 'status') {
      await printStatus(root);
    } else if (options.command === 'recover') {
      await recoverDev(root, options);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`[dev] Error: ${message}`);
    process.exit(1);
  }
}
