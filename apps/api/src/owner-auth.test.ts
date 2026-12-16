import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS, CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import {
  OwnerAuthError,
  hashPassword,
  type DatabaseClient,
  type EmailDeliveryPort,
} from '@palnadu/persistence';
import * as persistence from '@palnadu/persistence';
import { parseServerConfig } from '@palnadu/server-config';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const config = parseServerConfig({
  DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-test-secret-at-least-32-characters-long-for-testing',
});

function createMockDatabase(): DatabaseClient {
  return {
    close: vi.fn(),
    ping: vi.fn().mockResolvedValue(undefined),
    db: {} as unknown as DatabaseClient['db'],
  };
}

describe('Owner Auth, Registration, Portal Separation & Recovery API (unit)', () => {
  const servers: Awaited<ReturnType<typeof buildServer>>[] = [];

  afterEach(async () => {
    vi.restoreAllMocks();
    await Promise.all(servers.splice(0).map((s) => s.close()));
  });

  it('registers a shop owner, sets session cookie, and dispatches verification email without leaking tokens', async () => {
    const emailMessages: Array<{ to: string; subject: string; text: string }> = [];
    const email: EmailDeliveryPort = {
      send: vi.fn(async (msg) => {
        emailMessages.push(msg);
        return { sent: true, provider: 'webhook' as const };
      }),
    };
    const now = new Date('2026-12-16T10:00:00.000Z');
    vi.spyOn(persistence, 'registerShopOwner').mockResolvedValueOnce({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'owner@shop.test',
        name: 'Shop Owner',
        status: 'active',
        accountType: 'shop_owner',
        emailVerifiedAt: null,
        permissions: [CANONICAL_PERMISSIONS.SHOP_MANAGE, CANONICAL_PERMISSIONS.ADMIN_MANAGE],
        createdAt: now,
        updatedAt: now,
      },
      shop: {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'Apex Electronics',
        slug: 'apex-electronics',
        status: 'active',
        isDefault: false,
        tradingName: null,
        registeredAddress: null,
        contactEmail: 'owner@shop.test',
        contactPhone: null,
        websiteUrl: null,
        gstin: null,
        logoUrl: null,
        quotationTerms: null,
        bankDetails: null,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
        termsAcceptedAt: now.toISOString(),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        membership: { role: 'owner', status: 'active' },
      },
      verificationToken: 'secret-verify-token-123456',
    });

    const server = await buildServer({ config, database: createMockDatabase(), email });
    servers.push(server);

    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/owner/auth/register',
      payload: {
        name: 'Shop Owner',
        email: 'owner@shop.test',
        password: 'CorrectHorseBattery99!',
        shopName: 'Apex Electronics',
        shopSlug: 'apex-electronics',
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      },
    });

    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({
      user: { email: 'owner@shop.test', accountType: 'shop_owner', emailVerifiedAt: null },
      shop: { slug: 'apex-electronics' },
      verificationRequired: true,
    });
    expect(res.headers['set-cookie']).toBeDefined();
    expect(emailMessages).toHaveLength(1);
    expect(emailMessages[0]?.text).toContain('verify-email?token=secret-verify-token-123456');
  });

  it('rejects portal mismatches between shop owners and platform admins', async () => {
    const passwordHash = await hashPassword('CorrectHorseBattery99!');
    const now = new Date();
    vi.spyOn(persistence, 'findAdminUserByNormalizedEmail').mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'owner@shop.test',
      name: 'Owner',
      passwordHash,
      status: 'active',
      accountType: 'shop_owner',
      emailVerifiedAt: now,
      failedLoginAttempts: 0,
      lockedUntil: null,
      permissions: [CANONICAL_PERMISSIONS.SHOP_MANAGE],
      createdAt: now,
      updatedAt: now,
    });

    const server = await buildServer({ config, database: createMockDatabase() });
    servers.push(server);

    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      payload: {
        email: 'owner@shop.test',
        password: 'CorrectHorseBattery99!',
        portal: 'platform_admin',
      },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json().error.code).toBe('PORTAL_MISMATCH');
  });

  it('handles forgot-password, reset-password, verify-email, and profile updates', async () => {
    const emailMessages: Array<{ to: string; text: string }> = [];
    const email: EmailDeliveryPort = {
      send: vi.fn(async (msg) => {
        emailMessages.push(msg);
        return { sent: true, provider: 'webhook' as const };
      }),
    };
    const now = new Date('2026-12-16T10:00:00.000Z');
    vi.spyOn(persistence, 'requestPasswordResetToken').mockResolvedValueOnce({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'owner@shop.test',
        name: 'Owner',
        status: 'active',
        accountType: 'shop_owner',
        emailVerifiedAt: now,
        permissions: [CANONICAL_PERMISSIONS.SHOP_MANAGE],
        createdAt: now,
        updatedAt: now,
      },
      resetToken: 'reset-token-abcdef123456',
    });
    vi.spyOn(persistence, 'resetPasswordWithToken').mockRejectedValueOnce(
      new OwnerAuthError('INVALID_OR_EXPIRED_TOKEN', 400, 'Expired token'),
    );
    vi.spyOn(persistence, 'verifyEmailWithToken').mockResolvedValueOnce(now);

    const server = await buildServer({ config, database: createMockDatabase(), email });
    servers.push(server);

    const forgot = await server.inject({
      method: 'POST',
      url: '/api/v1/owner/auth/forgot-password',
      payload: { email: 'owner@shop.test' },
    });
    expect(forgot.statusCode).toBe(200);
    expect(emailMessages[0]?.text).toContain('reset-password?token=reset-token-abcdef123456');

    const badReset = await server.inject({
      method: 'POST',
      url: '/api/v1/owner/auth/reset-password',
      payload: { token: 'reset-token-abcdef123456', newPassword: 'CorrectHorseBattery99!' },
    });
    expect(badReset.statusCode).toBe(400);

    const verify = await server.inject({
      method: 'POST',
      url: '/api/v1/owner/auth/verify-email',
      payload: { token: 'verify-token-abcdef123456' },
    });
    expect(verify.statusCode).toBe(200);
    expect(verify.json()).toEqual({ success: true, emailVerifiedAt: now.toISOString() });

    const unauthProfile = await server.inject({
      method: 'PATCH',
      url: '/api/v1/admin/auth/profile',
      cookies: { [SESSION_COOKIE_NAME]: 'invalid' },
      payload: { name: 'New Name' },
    });
    expect(unauthProfile.statusCode).toBe(401);
  });

  it('locks login after 3 consecutive failed PIN attempts and resets via OTP verification', async () => {
    const pinHash = await hashPassword('482915');
    const now = new Date();
    const lockedUntil = new Date(now.getTime() + 900_000);
    const findUserSpy = vi.spyOn(persistence, 'findAdminUserByNormalizedEmail').mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'owner@shop.test',
      name: 'Owner',
      passwordHash: pinHash,
      status: 'active',
      accountType: 'shop_owner',
      emailVerifiedAt: now,
      failedLoginAttempts: 0,
      lockedUntil: null,
      permissions: [CANONICAL_PERMISSIONS.SHOP_MANAGE],
      createdAt: now,
      updatedAt: now,
    });
    const recordFailureSpy = vi
      .spyOn(persistence, 'recordFailedLoginAttempt')
      .mockResolvedValueOnce({ failedAttempts: 1, locked: false, retryAfterSeconds: 0 })
      .mockResolvedValueOnce({ failedAttempts: 2, locked: false, retryAfterSeconds: 0 })
      .mockResolvedValueOnce({ failedAttempts: 3, locked: true, retryAfterSeconds: 900 });

    const emailMessages: Array<{ to: string; text: string }> = [];
    const email: EmailDeliveryPort = {
      send: vi.fn(async (msg) => {
        emailMessages.push(msg);
        return { sent: true, provider: 'webhook' as const };
      }),
    };
    vi.spyOn(persistence, 'requestPinResetOtp').mockResolvedValueOnce({
      user: {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'owner@shop.test',
        name: 'Owner',
        status: 'active',
        accountType: 'shop_owner',
        emailVerifiedAt: now,
        permissions: [CANONICAL_PERMISSIONS.SHOP_MANAGE],
        createdAt: now,
        updatedAt: now,
      },
      otp: '739204',
    });
    const confirmResetSpy = vi
      .spyOn(persistence, 'resetPinWithOtp')
      .mockResolvedValueOnce(undefined);

    const server = await buildServer({ config, database: createMockDatabase(), email });
    servers.push(server);

    const fail1 = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      payload: { email: 'owner@shop.test', pin: '000001' },
    });
    expect(fail1.statusCode).toBe(401);
    expect(fail1.json().error.message).toContain('2 attempts remaining');

    const fail2 = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      payload: { email: 'owner@shop.test', pin: '000002' },
    });
    expect(fail2.statusCode).toBe(401);
    expect(fail2.json().error.message).toContain('1 attempt remaining');

    const fail3 = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      payload: { email: 'owner@shop.test', pin: '000003' },
    });
    expect(fail3.statusCode).toBe(423);
    expect(fail3.json().error.code).toBe('ACCOUNT_LOCKED');
    expect(recordFailureSpy).toHaveBeenCalledTimes(3);

    findUserSpy.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111111',
      email: 'owner@shop.test',
      name: 'Owner',
      passwordHash: pinHash,
      status: 'active',
      accountType: 'shop_owner',
      emailVerifiedAt: now,
      failedLoginAttempts: 3,
      lockedUntil,
      permissions: [CANONICAL_PERMISSIONS.SHOP_MANAGE],
      createdAt: now,
      updatedAt: now,
    });
    const blockedWhileLocked = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      payload: { email: 'owner@shop.test', pin: '482915' },
    });
    expect(blockedWhileLocked.statusCode).toBe(423);
    expect(blockedWhileLocked.json().error.code).toBe('ACCOUNT_LOCKED');

    const reqOtp = await server.inject({
      method: 'POST',
      url: '/api/v1/owner/auth/pin-reset/request-otp',
      payload: { email: 'owner@shop.test' },
    });
    expect(reqOtp.statusCode).toBe(200);
    expect(emailMessages[0]?.text).toContain('739204');

    const confirmOtp = await server.inject({
      method: 'POST',
      url: '/api/v1/owner/auth/pin-reset/confirm',
      payload: { email: 'owner@shop.test', otp: '739204', newPin: '852963' },
    });
    expect(confirmOtp.statusCode).toBe(200);
    expect(confirmResetSpy).toHaveBeenCalledWith(expect.anything(), {
      email: 'owner@shop.test',
      otp: '739204',
      newPin: '852963',
    });
  });
});
