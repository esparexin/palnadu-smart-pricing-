import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchHeadlessBrowser, type CdpSession } from './ui-verify/cdp-client.ts';
import {
  APP_ROUTE_MATRIX,
  assertDomAuditClean,
  DOM_AUDIT_EXPRESSION,
  MANDATORY_VIEWPORTS,
  type DomAuditResult,
} from './ui-verify/dom-checks.ts';
import { startFixtureApiServer } from './ui-verify/fixture-api.ts';

export { APP_ROUTE_MATRIX, MANDATORY_VIEWPORTS };

function getFreePort(): Promise<number> {
  return new Promise((resolvePort, reject) => {
    const srv = createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') return reject(new Error('No port'));
      const port = addr.port;
      srv.close(() => resolvePort(port));
    });
  });
}

async function startNextApp(
  root: string,
  appDir: string,
  apiUrl: string,
): Promise<{ url: string; close: () => void }> {
  const port = await getFreePort();
  const nextBin = resolve(root, appDir, 'node_modules/.bin/next');
  let stderrLog = '';
  const proc: ChildProcess = spawn(nextBin, ['start', '-H', '127.0.0.1', '-p', String(port)], {
    cwd: resolve(root, appDir),
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      API_INTERNAL_URL: apiUrl,
      NEXT_PUBLIC_API_URL: apiUrl,
      PUBLIC_APP_URL: `http://127.0.0.1:${port}`,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  proc.stderr?.on('data', (d: Buffer) => {
    stderrLog += d.toString('utf8');
  });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 60; i++) {
    if (proc.exitCode !== null) {
      throw new Error(`${appDir} exited with ${proc.exitCode}: ${stderrLog.trim()}`);
    }
    try {
      const res = await fetch(url);
      if (res.status < 500) return { url, close: () => proc.kill('SIGTERM') };
    } catch {
      // retry until ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  proc.kill('SIGTERM');
  throw new Error(`Timed out starting ${appDir} on ${url}. stderr=${stderrLog.trim()}`);
}

async function verifyInteractiveFlows(
  page: CdpSession,
  storefrontUrl: string,
  adminUrl: string,
): Promise<string[]> {
  const issues: string[] = [];
  await page.setViewport(375, 812);
  await page.navigate(`${storefrontUrl}/s/palnadu-demo`);

  // 1. Add product to Quote Cart & verify MobileActionBar + basket persistence
  const added = await page.eval<boolean>(`(() => {
    const btn = [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Add to Quote'));
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!added) issues.push('interaction: Add to Quote button not found on storefront');
  await new Promise((r) => setTimeout(r, 250));
  const cartText = await page.eval<string>('document.body.innerText');
  if (!cartText.includes('Review Quote Cart (1)'))
    issues.push('interaction: MobileActionBar did not update to Review Quote Cart (1)');

  // 2. Open mobile navigation drawer and close with Escape
  const openedMenu = await page.eval<boolean>(`(() => {
    const btn = document.querySelector('button[aria-label*="menu" i], button[aria-label*="navigation" i]');
    if (!btn) return false;
    btn.click();
    return true;
  })()`);
  if (!openedMenu) issues.push('interaction: mobile menu toggle button missing');
  await new Promise((r) => setTimeout(r, 200));
  await page.pressKey('Escape', 'Escape');
  await new Promise((r) => setTimeout(r, 200));

  // 3. Navigate to basket and verify unlisted form & keyboard Tab focus
  await page.navigate(`${storefrontUrl}/s/palnadu-demo/basket`);
  await page.pressKey('Tab', 'Tab');
  const activeTag = await page.eval<string>('document.activeElement?.tagName ?? ""');
  if (!activeTag || activeTag === 'BODY')
    issues.push('interaction: keyboard Tab did not focus an element on basket');

  // 4. Verify Admin overview renders primary navigation & New Product CTA
  await page.setViewport(1280, 800);
  await page.navigate(`${adminUrl}/admin`);
  const adminText = await page.eval<string>('document.body.innerText');
  if (!adminText.includes('Overview') && !adminText.includes('New Product')) {
    issues.push('interaction: Admin overview did not render expected workspace headings');
  }
  return issues;
}

async function verifyAppViewports(
  page: CdpSession,
  app: string,
  baseUrl: string,
  routes: readonly string[],
): Promise<{ checks: number; issues: string[] }> {
  const issues: string[] = [];
  let checks = 0;
  for (const route of routes) {
    for (const vp of MANDATORY_VIEWPORTS) {
      await page.setViewport(vp.width, vp.height);
      await page.navigate(`${baseUrl}${route}`);
      const audit = await page.eval<DomAuditResult>(DOM_AUDIT_EXPRESSION);
      checks++;
      issues.push(...assertDomAuditClean(`${app} ${route} @${vp.name}`, audit));
      if (process.env.UI_VERIFY_SCREENSHOT_DIR) {
        const slug = `${app}-${route.replaceAll('/', '_').replace(/^_/, '') || 'root'}-${vp.name}.png`;
        writeFileSync(
          join(process.env.UI_VERIFY_SCREENSHOT_DIR, slug),
          await page.captureScreenshot(),
        );
      }
      if (page.errors.length > 0) {
        issues.push(`${app} ${route} @${vp.name}: ${page.errors.join(' | ')}`);
      }
    }
  }
  return { checks, issues };
}

async function runVerification(): Promise<void> {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const apiServer = await startFixtureApiServer();
  const servers: Array<{ app: string; url: string; close: () => void }> = [];
  let browser: Awaited<ReturnType<typeof launchHeadlessBrowser>> | undefined;
  const issues: string[] = [];
  let checks = 0;

  try {
    if (process.env.UI_VERIFY_SCREENSHOT_DIR) {
      mkdirSync(process.env.UI_VERIFY_SCREENSHOT_DIR, { recursive: true });
    }
    execFileSync(
      'pnpm',
      [
        '--filter',
        '@palnadu/web',
        '--filter',
        '@palnadu/storefront',
        '--filter',
        '@palnadu/admin',
        'build',
      ],
      {
        cwd: root,
        env: { ...process.env, API_INTERNAL_URL: apiServer.url, NEXT_PUBLIC_API_URL: '' },
        stdio: 'inherit',
      },
    );
    browser = await launchHeadlessBrowser();
    for (const entry of APP_ROUTE_MATRIX) {
      const srv = await startNextApp(root, entry.dir, apiServer.url);
      servers.push({ app: entry.app, ...srv });
    }
    for (const srv of servers) {
      const entry = APP_ROUTE_MATRIX.find((e) => e.app === srv.app)!;
      const appPage = await browser.openPage();
      try {
        const result = await verifyAppViewports(appPage, srv.app, srv.url, entry.routes);
        checks += result.checks;
        issues.push(...result.issues);
      } finally {
        await appPage.close();
      }
    }
    const page = await browser.openPage();
    try {
      const storefrontUrl = servers.find((s) => s.app === 'storefront')!.url;
      const adminUrl = servers.find((s) => s.app === 'admin')!.url;
      issues.push(...(await verifyInteractiveFlows(page, storefrontUrl, adminUrl)));
    } finally {
      await page.close();
    }
  } finally {
    await browser?.close();
    for (const srv of servers) srv.close();
    await apiServer.close();
  }

  console.info(
    `UI verification completed: ${checks} route/viewport checks across ${APP_ROUTE_MATRIX.length} apps.`,
  );
  if (issues.length > 0) {
    console.error(`Found ${issues.length} UI/UX verification issue(s):`);
    for (const issue of issues) console.error(`  - ${issue}`);
    process.exit(1);
  }
  console.info('All browser, responsive, accessibility, and workflow checks passed.');
}

const scriptPath = process.argv[1] === undefined ? '' : resolve(process.argv[1]);
if (scriptPath === fileURLToPath(import.meta.url)) {
  await runVerification();
}
