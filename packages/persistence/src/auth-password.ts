import { and, eq } from 'drizzle-orm';
import {
  CANONICAL_PERMISSIONS,
  validateNewPassword,
  validateNewPin,
  type AccountType,
  type AdminUser,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { hashPassword, hashSessionToken, verifyPassword } from './crypto.js';
import { adminSessions, adminUsers } from './schema.js';

export function resolveAccountType(
  accountType: string | undefined,
  permissions: readonly string[],
): AccountType {
  if (
    accountType === 'platform_admin' ||
    permissions.includes(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE)
  ) {
    return 'platform_admin';
  }
  return 'shop_owner';
}

export function toAdminUserDto(row: {
  id: string;
  email: string;
  name: string;
  status: string;
  accountType?: string;
  emailVerifiedAt?: Date | null;
  permissions: string[];
  createdAt: Date;
  updatedAt: Date;
}): AdminUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    status: row.status as AdminUser['status'],
    accountType: resolveAccountType(row.accountType, row.permissions),
    emailVerifiedAt: row.emailVerifiedAt instanceof Date ? row.emailVerifiedAt.toISOString() : null,
    permissions: row.permissions as AdminUser['permissions'],
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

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

    const accountType = resolveAccountType(user.accountType, user.permissions);
    const enforcePinPolicy = accountType === 'shop_owner' && /^\d{6}$/.test(input.currentPassword);
    const policyError = enforcePinPolicy
      ? validateNewPin(input.newPassword)
      : validateNewPassword(input.newPassword, {
          email: user.email,
          name: user.name,
        });
    if (policyError) {
      throw new AuthServiceError('WEAK_PASSWORD', policyError);
    }

    const nextHash = await hashPassword(input.newPassword);
    await tx
      .update(adminUsers)
      .set({
        passwordHash: nextHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
        updatedAt: new Date(),
      })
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
