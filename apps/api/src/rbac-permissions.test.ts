import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import { DEFAULT_SHOP_ID, type DatabaseClient } from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const config = parseServerConfig({
  DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'test-session-secret-that-is-at-least-32-chars-long',
});

function createAuthDb(
  permissions: string[],
  existingBrandRow = {
    id: randomUUID(),
    name: 'Acme',
    slug: 'acme',
    createdAt: new Date(),
    updatedAt: new Date(),
  },
) {
  const userId = randomUUID();
  const authRow = [
    {
      session: { id: randomUUID(), userId, expiresAt: new Date(Date.now() + 100000) },
      user: {
        id: userId,
        email: 'admin@palnadusmart.in',
        name: 'Admin',
        status: 'active' as const,
        permissions,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    },
  ];

  const shopRows = [
    {
      shop: {
        id: DEFAULT_SHOP_ID,
        name: 'Default',
        slug: 'default',
        status: 'active',
        isDefault: true,
        tradingName: null,
        registeredAddress: null,
        contactEmail: null,
        contactPhone: null,
        websiteUrl: null,
        gstin: null,
        logoUrl: null,
        quotationTerms: null,
        bankDetails: null,
        termsVersion: '1.0',
        privacyVersion: '1.0',
        termsAcceptedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      membership: { role: 'owner', status: 'active' },
    },
  ];

  const selectChain = (tableName?: unknown, onInnerJoin = false): Record<string, unknown> => ({
    from: (t: unknown) =>
      selectChain((t as Record<symbol, unknown> | null)?.[Symbol.for('drizzle:Name')], false),
    innerJoin: () => selectChain(tableName, true),
    leftJoin: () => selectChain(tableName, onInnerJoin),
    where: () => selectChain(tableName, onInnerJoin),
    orderBy: async () => (tableName === 'shop_memberships' ? shopRows : []),
    limit: vi.fn().mockResolvedValue(onInnerJoin ? authRow : []),
  });

  return {
    close: vi.fn(),
    ping: vi.fn().mockResolvedValue(undefined),
    db: {
      select: vi.fn(() => selectChain()),
      insert: vi.fn().mockReturnValue({
        values: () => ({
          returning: vi.fn().mockResolvedValue([existingBrandRow]),
        }),
      }),
    } as unknown as DatabaseClient['db'],
  } as DatabaseClient;
}

describe('Catalogue RBAC Unification', () => {
  let server: Awaited<ReturnType<typeof buildServer>> | undefined;

  afterEach(async () => {
    await server?.close();
    server = undefined;
  });

  const id = randomUUID();
  const deleteRoutes = [
    `/api/v1/admin/brands/${id}`,
    `/api/v1/admin/categories/${id}`,
    `/api/v1/admin/products/${id}`,
    `/api/v1/admin/products/${id}/variants/${id}`,
    `/api/v1/admin/products/${id}/images/${id}`,
    `/api/v1/admin/products/${id}/relationships/${id}`,
  ];

  it('allows admin:manage across all catalogue CRUD route groups', async () => {
    const database = createAuthDb([CANONICAL_PERMISSIONS.ADMIN_MANAGE]);
    server = await buildServer({ config, database });
    const headers = {
      host: 'localhost:3000',
      cookie: `${SESSION_COOKIE_NAME}=${server.signCookie('valid-token')}`,
    };

    const postBrand = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/brands',
      headers,
      payload: { name: 'Acme', slug: 'acme' },
    });
    expect(postBrand.statusCode).toBe(201);

    for (const url of deleteRoutes) {
      const res = await server.inject({ method: 'DELETE', url, headers });
      expect(res.statusCode).not.toBe(401);
      expect(res.statusCode).not.toBe(403);
    }
  });

  it('rejects catalogue:read-only admins on all catalogue manage routes with 403', async () => {
    const database = createAuthDb([CANONICAL_PERMISSIONS.CATALOGUE_READ]);
    server = await buildServer({ config, database });
    const headers = {
      host: 'localhost:3000',
      cookie: `${SESSION_COOKIE_NAME}=${server.signCookie('valid-token')}`,
    };

    for (const url of deleteRoutes) {
      const res = await server.inject({ method: 'DELETE', url, headers });
      expect(res.statusCode).toBe(403);
      expect(res.json().error.code).toBe('FORBIDDEN');
    }
  });
});
