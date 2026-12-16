import { eq, sql } from 'drizzle-orm';
import { PIN_POLICY } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { adminUsers } from './schema.js';

export interface LockoutState {
  locked: boolean;
  retryAfterSeconds: number;
}

export function getUserLockoutState(
  user: { lockedUntil?: Date | null },
  now = new Date(),
): LockoutState {
  if (!(user.lockedUntil instanceof Date)) {
    return { locked: false, retryAfterSeconds: 0 };
  }
  const remainingMs = user.lockedUntil.getTime() - now.getTime();
  if (remainingMs <= 0) {
    return { locked: false, retryAfterSeconds: 0 };
  }
  return { locked: true, retryAfterSeconds: Math.ceil(remainingMs / 1000) };
}

export async function recordFailedLoginAttempt(
  db: DbExecutor,
  userId: string,
): Promise<{ failedAttempts: number; locked: boolean; retryAfterSeconds: number }> {
  if (!('update' in db) || typeof db.update !== 'function') {
    return { failedAttempts: 1, locked: false, retryAfterSeconds: 0 };
  }

  const maxAttempts = sql.raw(String(PIN_POLICY.MAX_FAILED_ATTEMPTS));
  const lockoutInterval = sql.raw(`interval '${PIN_POLICY.LOCKOUT_SECONDS} seconds'`);
  const nextAttemptsExpr = sql`case when ${adminUsers.lockedUntil} is not null and ${adminUsers.lockedUntil} <= now() then 1 else ${adminUsers.failedLoginAttempts} + 1 end`;

  const [updated] = await db
    .update(adminUsers)
    .set({
      failedLoginAttempts: nextAttemptsExpr,
      lockedUntil: sql`case when (${nextAttemptsExpr}) >= ${maxAttempts} then now() + ${lockoutInterval} else null end`,
      updatedAt: sql`now()`,
    })
    .where(eq(adminUsers.id, userId))
    .returning({
      failedLoginAttempts: adminUsers.failedLoginAttempts,
      lockedUntil: adminUsers.lockedUntil,
    });

  if (!updated) {
    return { failedAttempts: 1, locked: false, retryAfterSeconds: 0 };
  }
  const lockout = getUserLockoutState(updated);
  return {
    failedAttempts: updated.failedLoginAttempts,
    locked: lockout.locked,
    retryAfterSeconds: lockout.retryAfterSeconds,
  };
}

export async function resetLoginLockout(db: DbExecutor, userId: string): Promise<void> {
  if (!('update' in db) || typeof db.update !== 'function') return;
  await db
    .update(adminUsers)
    .set({ failedLoginAttempts: 0, lockedUntil: null, updatedAt: sql`now()` })
    .where(eq(adminUsers.id, userId));
}
