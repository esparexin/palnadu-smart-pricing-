import { z } from 'zod';

export const PASSWORD_POLICY = {
  MIN_LENGTH: 12,
  LOGIN_MIN_LENGTH: 8,
  MAX_LENGTH: 128,
} as const;

const COMMON_PASSWORDS = new Set([
  'password1234',
  'password12345',
  'password@123',
  'password2025',
  'password2026',
  '123456789012',
  '1234567890123',
  'qwerty123456',
  'qwertyuiop12',
  'qwertyuiopasdf',
  'admin1234567',
  'admin@123456',
  'administrator',
  'welcome12345',
  'welcome@1234',
  'letmein12345',
  'changeme1234',
  'changeme@123',
  'palnadu12345',
  'palnaduadmin',
  'smartquote12',
  'smartquote123',
  'smartpricing',
  'testpassword1',
  'iloveyou1234',
  '111111111111',
  '000000000000',
  'abc123456789',
  'abcd12345678',
]);

const SEQUENTIAL_DIGITS = '01234567890123456789';
const REVERSE_DIGITS = '98765432109876543210';

/**
 * Checks whether a password matches known compromised, repeated, or sequential patterns.
 * Preserves verbatim caller input without mutating or logging it.
 */
export function isCommonPassword(password: string): boolean {
  const normalized = password.trim().toLowerCase();
  if (!normalized) return true;
  if (COMMON_PASSWORDS.has(normalized)) return true;
  if (new Set(normalized).size < 3) return true;
  if (/^\d+$/.test(normalized)) {
    if (SEQUENTIAL_DIGITS.includes(normalized) || REVERSE_DIGITS.includes(normalized)) {
      return true;
    }
  }
  return false;
}

/**
 * Validates a new password against length, common-password, and identity-similarity rules.
 * Returns null if valid or a safe human-readable validation message.
 */
export function validateNewPassword(
  password: string,
  context?: { email?: string; name?: string },
): string | null {
  if (typeof password !== 'string' || password.length < PASSWORD_POLICY.MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters`;
  }
  if (password.length > PASSWORD_POLICY.MAX_LENGTH) {
    return `Password cannot exceed ${PASSWORD_POLICY.MAX_LENGTH} characters`;
  }
  if (isCommonPassword(password)) {
    return 'Password is too common or predictable; choose a stronger passphrase';
  }

  const lower = password.toLowerCase();
  const normalizedEmail = context?.email?.trim().toLowerCase();
  if (normalizedEmail) {
    const localPart = normalizedEmail.split('@')[0] ?? '';
    if (lower.includes(normalizedEmail) || (localPart.length >= 4 && lower.includes(localPart))) {
      return 'Password must not contain your email address';
    }
  }
  return null;
}

export const StrongPasswordSchema = z
  .string()
  .min(
    PASSWORD_POLICY.MIN_LENGTH,
    `Password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters`,
  )
  .max(
    PASSWORD_POLICY.MAX_LENGTH,
    `Password cannot exceed ${PASSWORD_POLICY.MAX_LENGTH} characters`,
  )
  .superRefine((password, ctx) => {
    const issue = validateNewPassword(password);
    if (issue) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: issue });
    }
  });
