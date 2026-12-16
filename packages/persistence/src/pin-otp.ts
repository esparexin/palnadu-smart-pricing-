import { randomInt } from 'node:crypto';
import { and, desc, eq, gt, isNull, sql } from 'drizzle-orm';
import { PIN_POLICY, validateNewPin } from '@palnadu/contracts';
import type { DatabaseClient, DbExecutor } from './client.js';
import { findAdminUserByNormalizedEmail, type SafeAdminUser } from './auth.js';
import { OwnerAuthError } from './auth-recovery.js';
import { hashPassword, hashSessionToken } from './crypto.js';
import { adminSessions, adminUsers, authTokens } from './schema.js';

function hashOtpForUser(userId: string, otp: string): string {
  return hashSessionToken(`${userId}:pin-reset-otp:${otp.trim()}`);
}

export async function requestPinResetOtp(
  db: DbExecutor,
  email: string,
): Promise<{ user: SafeAdminUser; otp: string } | null> {
  const user = await findAdminUserByNormalizedEmail(db, email);
  if (!user || user.status !== 'active') return null;

  const otp = String(randomInt(100_000, 1_000_000));
  const tokenHash = hashOtpForUser(user.id, otp);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + PIN_POLICY.OTP_TTL_MINUTES * 60 * 1000);

  await db
    .update(authTokens)
    .set({ consumedAt: now })
    .where(
      and(
        eq(authTokens.userId, user.id),
        eq(authTokens.purpose, 'pin_reset_otp'),
        isNull(authTokens.consumedAt),
      ),
    );

  await db.insert(authTokens).values({
    userId: user.id,
    purpose: 'pin_reset_otp',
    tokenHash,
    expiresAt,
    attempts: 0,
  });

  return { user: user as SafeAdminUser, otp };
}

export async function resetPinWithOtp(
  db: DatabaseClient['db'],
  input: { email: string; otp: string; newPin: string },
): Promise<void> {
  const policyError = validateNewPin(input.newPin);
  if (policyError) {
    throw new OwnerAuthError('WEAK_PIN', 400, policyError);
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const nextHash = await hashPassword(input.newPin);

  await db.transaction(async (tx) => {
    const now = new Date();
    const user = await findAdminUserByNormalizedEmail(tx, normalizedEmail);
    if (!user || user.status !== 'active') {
      throw new OwnerAuthError(
        'INVALID_OR_EXPIRED_OTP',
        400,
        'The verification OTP is invalid or has expired.',
      );
    }

    const [latestOtp] = await tx
      .select()
      .from(authTokens)
      .where(
        and(
          eq(authTokens.userId, user.id),
          eq(authTokens.purpose, 'pin_reset_otp'),
          isNull(authTokens.consumedAt),
          gt(authTokens.expiresAt, now),
        ),
      )
      .orderBy(desc(authTokens.createdAt))
      .limit(1);

    if (!latestOtp || latestOtp.attempts >= PIN_POLICY.MAX_OTP_ATTEMPTS) {
      throw new OwnerAuthError(
        'INVALID_OR_EXPIRED_OTP',
        400,
        'OTP has expired or exceeded verification attempts. Please request a new OTP.',
      );
    }

    const candidateHash = hashOtpForUser(user.id, input.otp);
    if (candidateHash !== latestOtp.tokenHash) {
      const nextAttempts = latestOtp.attempts + 1;
      await tx
        .update(authTokens)
        .set({
          attempts: nextAttempts,
          ...(nextAttempts >= PIN_POLICY.MAX_OTP_ATTEMPTS ? { consumedAt: now } : {}),
        })
        .where(eq(authTokens.id, latestOtp.id));
      throw new OwnerAuthError(
        'INVALID_OR_EXPIRED_OTP',
        400,
        'Invalid OTP code. Please verify and try again.',
      );
    }

    const consumed = await tx
      .update(authTokens)
      .set({ consumedAt: now })
      .where(and(eq(authTokens.id, latestOtp.id), isNull(authTokens.consumedAt)))
      .returning({ id: authTokens.id });

    if (consumed.length === 0) {
      throw new OwnerAuthError('INVALID_OR_EXPIRED_OTP', 400, 'This OTP has already been used.');
    }

    await tx
      .update(adminUsers)
      .set({
        passwordHash: nextHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
        emailVerifiedAt: user.emailVerifiedAt ?? now,
        updatedAt: sql`now()`,
      })
      .where(eq(adminUsers.id, user.id));

    await tx.delete(adminSessions).where(eq(adminSessions.userId, user.id));
  });
}
