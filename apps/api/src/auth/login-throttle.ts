export interface LoginThrottleConfig {
  maxFailedAttempts: number;
  lockoutSeconds: number;
  progressiveDelayMs: number;
  maxIpAttemptsPerMinute: number;
}

interface FailureState {
  count: number;
  lastFailureAt: number;
  lockedUntil: number;
}

interface IpWindowState {
  attempts: number;
  windowStart: number;
}

const MAX_TRACKED_KEYS = 5000;
const ACCOUNT_FAILURE_WINDOW_MS = 15 * 60 * 1000;
const IP_WINDOW_MS = 60 * 1000;
const MAX_PROGRESSIVE_DELAY_MS = 2000;

export class LoginThrottle {
  private readonly accounts = new Map<string, FailureState>();
  private readonly ips = new Map<string, IpWindowState>();
  private readonly config: LoginThrottleConfig;

  constructor(config: LoginThrottleConfig) {
    this.config = config;
  }

  private pruneExpired(now: number): void {
    if (this.accounts.size >= MAX_TRACKED_KEYS) {
      for (const [key, state] of this.accounts) {
        if (state.lockedUntil <= now && now - state.lastFailureAt > ACCOUNT_FAILURE_WINDOW_MS) {
          this.accounts.delete(key);
        }
      }
      while (this.accounts.size >= MAX_TRACKED_KEYS) {
        const oldest = this.accounts.keys().next().value;
        if (!oldest) break;
        this.accounts.delete(oldest);
      }
    }
    if (this.ips.size >= MAX_TRACKED_KEYS) {
      for (const [key, state] of this.ips) {
        if (now - state.windowStart >= IP_WINDOW_MS) {
          this.ips.delete(key);
        }
      }
    }
  }

  public check(emailKey: string, ipKey: string, now = Date.now()): number {
    const accountState = this.accounts.get(emailKey);
    if (accountState) {
      if (accountState.lockedUntil > now) {
        return Math.max(1, Math.ceil((accountState.lockedUntil - now) / 1000));
      }
      if (accountState.lockedUntil > 0 && accountState.lockedUntil <= now) {
        this.accounts.delete(emailKey);
      }
    }

    const ipState = this.ips.get(ipKey);
    if (ipState && now - ipState.windowStart < IP_WINDOW_MS) {
      if (ipState.attempts >= this.config.maxIpAttemptsPerMinute) {
        return Math.max(1, Math.ceil((ipState.windowStart + IP_WINDOW_MS - now) / 1000));
      }
    }
    return 0;
  }

  public recordIpAttempt(ipKey: string, now = Date.now()): void {
    this.pruneExpired(now);
    const existing = this.ips.get(ipKey);
    if (!existing || now - existing.windowStart >= IP_WINDOW_MS) {
      this.ips.set(ipKey, { attempts: 1, windowStart: now });
      return;
    }
    existing.attempts += 1;
  }

  public async recordFailure(emailKey: string, ipKey: string, now = Date.now()): Promise<number> {
    this.recordIpAttempt(ipKey, now);
    const existing = this.accounts.get(emailKey);
    const activeCount =
      existing && now - existing.lastFailureAt <= ACCOUNT_FAILURE_WINDOW_MS ? existing.count : 0;
    const nextCount = activeCount + 1;
    const lockedUntil =
      nextCount >= this.config.maxFailedAttempts ? now + this.config.lockoutSeconds * 1000 : 0;

    this.accounts.set(emailKey, { count: nextCount, lastFailureAt: now, lockedUntil });

    if (nextCount >= 2 && this.config.progressiveDelayMs > 0) {
      const delay = Math.min(
        this.config.progressiveDelayMs * 2 ** (nextCount - 2),
        MAX_PROGRESSIVE_DELAY_MS,
      );
      await new Promise((resolve) => setTimeout(resolve, delay));
      return delay;
    }
    return 0;
  }

  public clearAccount(emailKey: string): void {
    this.accounts.delete(emailKey);
  }
}
