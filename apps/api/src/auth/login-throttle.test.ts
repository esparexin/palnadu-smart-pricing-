import { describe, expect, it } from 'vitest';
import { LoginThrottle } from './login-throttle.js';

describe('LoginThrottle', () => {
  it('applies progressive delay, locks account after max failures, and clears on success', async () => {
    const throttle = new LoginThrottle({
      maxFailedAttempts: 3,
      lockoutSeconds: 600,
      progressiveDelayMs: 15,
      maxIpAttemptsPerMinute: 20,
    });
    const now = 1_000_000;

    expect(throttle.check('alice@example.com', '1.2.3.4', now)).toBe(0);
    expect(await throttle.recordFailure('alice@example.com', '1.2.3.4', now)).toBe(0);
    expect(await throttle.recordFailure('alice@example.com', '1.2.3.4', now + 100)).toBe(15);
    expect(throttle.check('alice@example.com', '1.2.3.4', now + 200)).toBe(0);

    await throttle.recordFailure('alice@example.com', '1.2.3.4', now + 300);
    const lockSeconds = throttle.check('alice@example.com', '9.9.9.9', now + 400);
    expect(lockSeconds).toBeGreaterThanOrEqual(599);

    throttle.clearAccount('alice@example.com');
    expect(throttle.check('alice@example.com', '9.9.9.9', now + 500)).toBe(0);
  });

  it('throttles multi-account failed logins from the same IP address', async () => {
    const throttle = new LoginThrottle({
      maxFailedAttempts: 5,
      lockoutSeconds: 900,
      progressiveDelayMs: 0,
      maxIpAttemptsPerMinute: 3,
    });
    const now = 2_000_000;

    await throttle.recordFailure('u1@example.com', '10.0.0.5', now);
    await throttle.recordFailure('u2@example.com', '10.0.0.5', now + 1000);
    await throttle.recordFailure('u3@example.com', '10.0.0.5', now + 2000);

    expect(throttle.check('bob@example.com', '10.0.0.5', now + 3000)).toBeGreaterThan(0);
    expect(throttle.check('bob@example.com', '10.0.0.6', now + 3000)).toBe(0);
  });
});
