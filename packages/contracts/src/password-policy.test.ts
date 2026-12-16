import { describe, expect, it } from 'vitest';
import { ChangePasswordRequestSchema, isCommonPassword, validateNewPassword } from './auth.js';

describe('Password policy & ChangePasswordRequestSchema', () => {
  it('enforces min/max length while preserving spaces in passphrases', () => {
    expect(validateNewPassword('Short#123')).toContain('at least 12 characters');
    expect(validateNewPassword('A'.repeat(129))).toContain('cannot exceed 128 characters');
    expect(validateNewPassword('  correct horse battery staple  ')).toBeNull();
  });

  it('blocks common, repeated, sequential, and identity-matching passwords', () => {
    expect(isCommonPassword('Password1234')).toBe(true);
    expect(isCommonPassword('aaaaaaaaaaaa')).toBe(true);
    expect(isCommonPassword('123456789012')).toBe(true);
    expect(validateNewPassword('Password1234')).toContain('too common');
    expect(
      validateNewPassword('MyPass-alice.smith-99', { email: 'alice.smith@example.com' }),
    ).toContain('email');
  });

  it('rejects password reuse and preserves verbatim passwords in ChangePasswordRequestSchema', () => {
    const reuse = ChangePasswordRequestSchema.safeParse({
      currentPassword: '  ValidPassphrase#2026  ',
      newPassword: '  ValidPassphrase#2026  ',
    });
    expect(reuse.success).toBe(false);

    const valid = ChangePasswordRequestSchema.safeParse({
      currentPassword: '  ValidPassphrase#2026  ',
      newPassword: '  StrongerPassphrase#2027  ',
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.newPassword).toBe('  StrongerPassphrase#2027  ');
    }
  });
});
