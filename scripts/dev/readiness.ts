import type { ChildProcess } from 'node:child_process';

export async function waitForHttpReady(
  url: string,
  proc: ChildProcess,
  label: string,
  getStderrTail: () => string,
  timeoutMs = 45_000,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      const tail = getStderrTail().trim();
      throw new Error(
        `${label} exited early with code ${proc.exitCode}.${tail ? `\n${tail}` : ''}`,
      );
    }
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (response.status < 500) {
        return;
      }
    } catch {
      // Service is still binding its port
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  const tail = getStderrTail().trim();
  throw new Error(`Timed out waiting for ${label} at ${url}.${tail ? `\n${tail}` : ''}`);
}

export async function checkHttpStatus(
  url: string,
): Promise<{ reachable: boolean; status: number | null; ok: boolean }> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
    return { reachable: true, status: response.status, ok: response.status < 500 };
  } catch {
    return { reachable: false, status: null, ok: false };
  }
}
