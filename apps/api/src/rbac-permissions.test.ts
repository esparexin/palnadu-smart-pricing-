import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import type { DatabaseClient } from '@palnadu/persistence';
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

  const selectChain = (onInnerJoin: boolean): Record<string, unknown> => ({
    from: () => selectChain(onInnerJoin),
    innerJoin: () => selectChain(true),
    leftJoin: () => selectChain(onInnerJoin),
    where: () => selectChain(onInnerJoin),
    orderBy: () => selectChain(onInnerJoin),
    limit: vi.fn().mockResolvedValue(onInnerJoin ? authRow : []),
  });

  return {
    close: vi.fn(),
    ping: vi.fn().mockResolvedValue(undefined),
    db: {
      select: vi.fn(() => selectChain(false)),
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
