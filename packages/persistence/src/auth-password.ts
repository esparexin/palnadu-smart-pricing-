import { and, eq } from 'drizzle-orm';
import { validateNewPassword } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { hashPassword, hashSessionToken, verifyPassword } from './crypto.js';
import { adminSessions, adminUsers } from './schema.js';

export type AuthErrorCode =
  'UNAUTHORIZED' | 'INVALID_CURRENT_PASSWORD' | 'PASSWORD_REUSE' | 'WEAK_PASSWORD';

export class AuthServiceError extends Error {
  public readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthServiceError';
    this.code = code;
  }
}

export interface ChangeAdminPasswordInput {
  userId: string;
  currentPassword: string;
  newPassword: string;
  newSessionToken: string;
  expiresAt: Date;
}

/**
 * Verifies the user's current password, enforces password policy, updates passwordHash,
 * revokes all existing sessions, and creates a newly rotated session in one transaction.
 */
export async function changeAdminPassword(
  db: DbExecutor,
  input: ChangeAdminPasswordInput,
): Promise<{ expiresAt: Date }> {
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select()
      .from(adminUsers)
      .where(and(eq(adminUsers.id, input.userId), eq(adminUsers.status, 'active')))
      .limit(1);

    if (!user) {
      throw new AuthServiceError('UNAUTHORIZED', 'Active administrator account not found');
    }

    const currentValid = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!currentValid) {
      throw new AuthServiceError('INVALID_CURRENT_PASSWORD', 'Current password is incorrect');
    }

    if (input.newPassword === input.currentPassword) {
      throw new AuthServiceError(
        'PASSWORD_REUSE',
        'New password must be different from your current password',
      );
    }

    const policyError = validateNewPassword(input.newPassword, {
      email: user.email,
      name: user.name,
    });
    if (policyError) {
      throw new AuthServiceError('WEAK_PASSWORD', policyError);
    }

    const nextHash = await hashPassword(input.newPassword);
    await tx
      .update(adminUsers)
      .set({ passwordHash: nextHash, updatedAt: new Date() })
      .where(eq(adminUsers.id, user.id));

    await tx.delete(adminSessions).where(eq(adminSessions.userId, user.id));
    await tx.insert(adminSessions).values({
      userId: user.id,
      sessionTokenHash: hashSessionToken(input.newSessionToken),
      expiresAt: input.expiresAt,
    });

    return { expiresAt: input.expiresAt };
  });
}
