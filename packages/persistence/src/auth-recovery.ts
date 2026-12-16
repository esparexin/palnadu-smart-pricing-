import { and, eq, gt, isNull } from 'drizzle-orm';
import { validateNewPassword } from '@palnadu/contracts';
import type { DatabaseClient, DbExecutor } from './client.js';
import { findAdminUserByNormalizedEmail, type SafeAdminUser } from './auth.js';
import { generateSessionToken, hashPassword, hashSessionToken } from './crypto.js';
import { adminSessions, adminUsers, authTokens } from './schema.js';

export type OwnerAuthErrorCode =
  | 'EMAIL_ALREADY_REGISTERED'
  | 'SHOP_SLUG_CONFLICT'
  | 'RESERVED_SHOP_SLUG'
  | 'INVALID_TERMS_VERSION'
  | 'WEAK_PASSWORD'
  | 'WEAK_PIN'
  | 'INVALID_OR_EXPIRED_TOKEN'
  | 'INVALID_OR_EXPIRED_OTP'
  | 'NOT_FOUND';

export class OwnerAuthError extends Error {
  public readonly code: OwnerAuthErrorCode;
  public readonly statusCode: 400 | 404 | 409;

  constructor(code: OwnerAuthErrorCode, statusCode: 400 | 404 | 409, message: string) {
    super(message);
    this.name = 'OwnerAuthError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export type AuthTokenPurpose = 'email_verification' | 'password_reset';

const TOKEN_TTL_MS: Record<AuthTokenPurpose, number> = {
  email_verification: 24 * 60 * 60 * 1000,
  password_reset: 30 * 60 * 1000,
};

export async function issueAuthToken(
  db: DbExecutor,
  userId: string,
  purpose: AuthTokenPurpose,
): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TOKEN_TTL_MS[purpose]);

  await db
    .update(authTokens)
    .set({ consumedAt: now })
    .where(
      and(
        eq(authTokens.userId, userId),
        eq(authTokens.purpose, purpose),
        isNull(authTokens.consumedAt),
      ),
    );

  await db.insert(authTokens).values({ userId, purpose, tokenHash, expiresAt });
  return { rawToken, expiresAt };
}

async function consumeValidToken(
  tx: DbExecutor,
  rawToken: string,
  purpose: AuthTokenPurpose,
): Promise<{ tokenId: string; user: typeof adminUsers.$inferSelect }> {
  const tokenHash = hashSessionToken(rawToken.trim());
  const now = new Date();
  const rows = await tx
    .select({ tokenId: authTokens.id, user: adminUsers })
    .from(authTokens)
    .innerJoin(adminUsers, eq(authTokens.userId, adminUsers.id))
    .where(
      and(
        eq(authTokens.tokenHash, tokenHash),
        eq(authTokens.purpose, purpose),
        isNull(authTokens.consumedAt),
        gt(authTokens.expiresAt, now),
        eq(adminUsers.status, 'active'),
      ),
    )
    .limit(1);

  const match = rows[0];
  if (!match) {
    throw new OwnerAuthError(
      'INVALID_OR_EXPIRED_TOKEN',
      400,
      'This verification or reset link is invalid or has expired',
    );
  }

  const consumed = await tx
    .update(authTokens)
    .set({ consumedAt: now })
    .where(and(eq(authTokens.id, match.tokenId), isNull(authTokens.consumedAt)))
    .returning({ id: authTokens.id });
  if (consumed.length === 0) {
    throw new OwnerAuthError('INVALID_OR_EXPIRED_TOKEN', 400, 'This token has already been used');
  }

  return match;
}

export async function verifyEmailWithToken(
  db: DatabaseClient['db'],
  rawToken: string,
): Promise<Date> {
  return db.transaction(async (tx) => {
    const { user } = await consumeValidToken(tx, rawToken, 'email_verification');
    const verifiedAt = user.emailVerifiedAt ?? new Date();
    await tx
      .update(adminUsers)
      .set({ emailVerifiedAt: verifiedAt, updatedAt: new Date() })
      .where(eq(adminUsers.id, user.id));
    return verifiedAt;
  });
}

export async function requestPasswordResetToken(
  db: DbExecutor,
  email: string,
): Promise<{ user: SafeAdminUser; resetToken: string } | null> {
  const user = await findAdminUserByNormalizedEmail(db, email);
  if (!user || user.status !== 'active') return null;
  const { rawToken: resetToken } = await issueAuthToken(db, user.id, 'password_reset');
  return { user: user as SafeAdminUser, resetToken };
}

export async function resetPasswordWithToken(
  db: DatabaseClient['db'],
  rawToken: string,
  newPassword: string,
): Promise<void> {
  await db.transaction(async (tx) => {
    const { user } = await consumeValidToken(tx, rawToken, 'password_reset');
    const policyError = validateNewPassword(newPassword, { email: user.email, name: user.name });
    if (policyError) {
      throw new OwnerAuthError('WEAK_PASSWORD', 400, policyError);
    }
    const nextHash = await hashPassword(newPassword);
    await tx
      .update(adminUsers)
      .set({
        passwordHash: nextHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
        emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        updatedAt: new Date(),
      })
      .where(eq(adminUsers.id, user.id));
    await tx.delete(adminSessions).where(eq(adminSessions.userId, user.id));
  });
}
