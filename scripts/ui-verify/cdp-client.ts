import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const PLAYWRIGHT_SUBPATHS = [
  'chrome-headless-shell-mac-arm64/chrome-headless-shell',
  'chrome-headless-shell-linux-x64/chrome-headless-shell',
  'chrome-headless-shell-linux-arm64/chrome-headless-shell',
  'chrome-linux/chrome',
  'chrome-linux64/chrome',
  'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
  'chrome-mac/Chromium.app/Contents/MacOS/Chromium',
] as const;

export function resolveChromeBinary(): string {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH))
    return process.env.CHROME_PATH;
  const cacheDirs = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    join(homedir(), '.cache/ms-playwright'),
    join(homedir(), 'Library/Caches/ms-playwright'),
  ];
  for (const cacheDir of cacheDirs) {
    if (!cacheDir || !existsSync(cacheDir)) continue;
    const dirs = readdirSync(cacheDir)
      .filter((d) => d.startsWith('chromium_headless_shell-') || d.startsWith('chromium-'))
      .sort()
      .reverse();
    for (const dir of dirs)
      for (const sub of PLAYWRIGHT_SUBPATHS)
        if (existsSync(join(cacheDir, dir, sub))) return join(cacheDir, dir, sub);
  }
  const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  if (existsSync(macChrome)) return macChrome;
  for (const bin of ['google-chrome', 'chromium', 'chromium-browser']) {
    try {
      const found = execFileSync('which', [bin], { encoding: 'utf8' }).trim();
      if (found) return found;
    } catch {
      // continue searching
    }
  }
  throw new Error('No headless Chromium/Chrome binary found. Set CHROME_PATH.');
}

export class CdpSession {
  private readonly ws: WebSocket;
  private nextId = 1;
  private readonly pending = new Map<
    number,
    { resolve: (v: unknown) => void; reject: (e: Error) => void }
  >();
  public readonly errors: string[] = [];

  private constructor(ws: WebSocket) {
    this.ws = ws;
    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data)) as {
        id?: number;
        result?: unknown;
        error?: { message: string };
        method?: string;
        params?: Record<string, unknown>;
      };
      if (msg.id !== undefined) {
        const p = this.pending.get(msg.id);
        if (p) {
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(msg.error.message));
          else p.resolve(msg.result);
        }
        return;
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        const details = (msg.params?.exceptionDetails ?? {}) as { text?: string };
        this.errors.push(`Page exception: ${details.text ?? 'unknown'}`);
      } else if (msg.method === 'Log.entryAdded') {
        const entry = (msg.params?.entry ?? {}) as { level?: string; text?: string; url?: string };
        if (entry.level === 'error') {
          this.errors.push(
            `Console error: ${entry.text ?? 'unknown'}${entry.url ? ` (${entry.url})` : ''}`,
          );
        }
      }
    });
    const rejectPending = (reason: string) => {
      for (const p of this.pending.values()) p.reject(new Error(reason));
      this.pending.clear();
    };
    ws.addEventListener('close', () => rejectPending('CDP socket closed'));
    ws.addEventListener('error', () => rejectPending('CDP socket error'));
  }

  public static async connect(wsUrl: string): Promise<CdpSession> {
    const ws = new WebSocket(wsUrl);
    await new Promise<void>((resolve, reject) => {
      ws.addEventListener('open', () => resolve(), { once: true });
      ws.addEventListener('error', () => reject(new Error(`CDP socket failed: ${wsUrl}`)), {
        once: true,
      });
    });
    const session = new CdpSession(ws);
    await session.send('Page.enable');
    await session.send('Runtime.enable');
    await session.send('Log.enable');
    return session;
  }

  public send(method: string, params: Record<string, unknown> = {}): Promise<unknown> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP command timed out: ${method}`));
      }, 30_000);
      this.pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  public async captureScreenshot(): Promise<Buffer> {
    const res = (await this.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
    return Buffer.from(res.data, 'base64');
  }

  public async setViewport(width: number, height: number): Promise<void> {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: width <= 430 ? 2 : 1,
      mobile: width <= 430,
    });
  }

  public async navigate(url: string): Promise<void> {
    this.errors.length = 0;
    const expected = new URL(url).origin + new URL(url).pathname;
    await this.send('Page.navigate', { url });
    for (let i = 0; i < 80; i++) {
      const settled = await this.eval<boolean>(`(() => {
        if (location.origin + location.pathname !== ${JSON.stringify(expected)}) return false;
        if (document.readyState !== 'complete') return false;
        if ((document.body?.innerText || '').includes('Authenticating session...')) return false;
        const main = document.querySelector('main');
        if (!main || main.closest('[hidden]')) return false;
        const r = main.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !document.querySelector('[aria-busy="true"]');
      })()`);
      if (settled) break;
      await new Promise((r) => setTimeout(r, 100));
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  public async eval<T>(expression: string): Promise<T> {
    const res = (await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    })) as { result?: { value?: T }; exceptionDetails?: { text?: string } };
    if (res.exceptionDetails) {
      throw new Error(`Eval failed: ${res.exceptionDetails.text ?? 'error'}`);
    }
    return res.result?.value as T;
  }

  public async pressKey(key: string, code = key): Promise<void> {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code });
  }

  public async close(): Promise<void> {
    this.ws.close();
  }
}

export async function launchHeadlessBrowser(): Promise<{
  openPage: () => Promise<CdpSession>;
  close: () => Promise<void>;
}> {
  const binary = resolveChromeBinary();
  const userDataDir = mkdtempSync(join(tmpdir(), 'palnadu-cdp-'));
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ];
  const proc: ChildProcess = spawn(binary, args, { stdio: ['ignore', 'ignore', 'pipe'] });

  const wsBase = await new Promise<string>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('Timed out waiting for DevTools WebSocket')),
      15_000,
    );
    proc.stderr?.on('data', (chunk: Buffer) => {
      const m = chunk.toString('utf8').match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.once('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Browser exited early with code ${code}`));
    });
  });

  const port = new URL(wsBase).port;
  return {
    openPage: async () => {
      const res = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' });
      const target = (await res.json()) as { webSocketDebuggerUrl: string };
      return CdpSession.connect(target.webSocketDebuggerUrl);
    },
    close: async () => {
      if (proc.exitCode === null) {
        await new Promise<void>((resolve) => {
          const timer = setTimeout(() => {
            proc.kill('SIGKILL');
            resolve();
          }, 3000);
          proc.once('exit', () => {
            clearTimeout(timer);
            resolve();
          });
          proc.kill('SIGTERM');
        });
      }
      rmSync(userDataDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    },
  };
}
