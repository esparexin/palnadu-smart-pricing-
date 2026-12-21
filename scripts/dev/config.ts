import { resolve } from 'node:path';

export type FrontendAppName = 'web' | 'storefront' | 'admin';
export type DevCommand = 'up' | 'start' | 'stop' | 'restart' | 'status' | 'recover';

export interface FrontendAppSpec {
  name: FrontendAppName;
  filter: string;
  dir: string;
  port: number;
}

export const DEV_HOST = '127.0.0.1';
export const API_PORT = 3001;

export const FRONTEND_APPS: Record<FrontendAppName, FrontendAppSpec> = {
  web: { name: 'web', filter: '@palnadu/web', dir: 'apps/web', port: 3000 },
  storefront: {
    name: 'storefront',
    filter: '@palnadu/storefront',
    dir: 'apps/storefront',
    port: 3002,
  },
  admin: { name: 'admin', filter: '@palnadu/admin', dir: 'apps/admin', port: 3003 },
};

export const ALL_FRONTEND_APP_NAMES: FrontendAppName[] = ['web', 'storefront', 'admin'];

export interface DevCliOptions {
  command: DevCommand;
  apps: FrontendAppName[];
  detach: boolean;
  managed: boolean;
  clean: boolean;
}

export function getDevStateDir(root: string): string {
  return resolve(root, '.palnadu-dev');
}

export function getDevStateFile(root: string): string {
  return resolve(getDevStateDir(root), 'state.json');
}

export function getDevLockDir(root: string): string {
  return resolve(getDevStateDir(root), 'dev.lock');
}

export function getDevLogsDir(root: string): string {
  return resolve(getDevStateDir(root), 'logs');
}

export function parseDevCliArgs(argv: string[]): DevCliOptions {
  const validCommands = new Set<DevCommand>([
    'up',
    'start',
    'stop',
    'restart',
    'status',
    'recover',
  ]);
  let command: DevCommand = 'up';
  let apps: FrontendAppName[] = ['web'];
  let detach = false;
  let managed = false;
  let clean = false;

  for (const arg of argv) {
    if (arg === '--') continue;
    if (!arg.startsWith('-') && validCommands.has(arg as DevCommand)) {
      command = arg as DevCommand;
      continue;
    }
    if (arg === '--all') {
      apps = [...ALL_FRONTEND_APP_NAMES];
      continue;
    }
    if (arg === '--detach') {
      detach = true;
      continue;
    }
    if (arg === '--managed') {
      managed = true;
      continue;
    }
    if (arg === '--clean') {
      clean = true;
      continue;
    }
    if (arg.startsWith('--apps=')) {
      const requested = arg
        .slice('--apps='.length)
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
      if (requested.length === 0) {
        throw new Error('Option --apps requires at least one app (web, storefront, admin).');
      }
      for (const name of requested) {
        if (!(name in FRONTEND_APPS)) {
          throw new Error(`Unknown frontend app "${name}". Valid apps: web, storefront, admin.`);
        }
      }
      apps = [...new Set(requested)] as FrontendAppName[];
      continue;
    }
    throw new Error(`Unknown argument "${arg}".`);
  }

  return { command, apps, detach, managed, clean };
}
