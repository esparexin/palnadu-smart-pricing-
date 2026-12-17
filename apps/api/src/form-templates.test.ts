import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseServerConfig } from '@palnadu/server-config';
import { DEFAULT_SHOP_ID, type DatabaseClient } from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const config = parseServerConfig({
  DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'test-session-secret-that-is-at-least-32-chars-long',
});

const ADMIN_USER = {
  id: randomUUID(),
  email: 'admin@palnadusmart.in',
  name: 'Admin',
  status: 'active' as const,
  permissions: ['catalogue:manage', 'catalogue:read'],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const AUTH_ROW = [
  {
    session: { id: randomUUID(), userId: ADMIN_USER.id, expiresAt: new Date(Date.now() + 100000) },
    user: ADMIN_USER,
  },
];

const SHOP_MEMBERSHIP_ROW = [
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

function makeMockDb(overrides?: Record<string, unknown[]>) {
  return {
    close: vi.fn(),
    ping: vi.fn().mockResolvedValue(undefined),
    db: {
      select: () => ({
        from: (table: unknown) => {
          const name = String((table as Record<symbol, unknown>)[Symbol.for('drizzle:Name')]);
          const rows = overrides?.[name] ?? [];
          const chain = {
            innerJoin: () => chain,
            where: () => {
              const res = Promise.resolve(rows) as Promise<unknown[]> & {
                limit: () => Promise<unknown[]>;
                orderBy: () => Promise<unknown[]>;
              };
              res.limit = async () => (name === 'admin_sessions' ? AUTH_ROW : rows);
              res.orderBy = async () => (name === 'shop_memberships' ? SHOP_MEMBERSHIP_ROW : rows);
              return res;
            },
            limit: async () => rows,
            orderBy: async () => rows,
          };
          return chain;
        },
      }),
    } as unknown as DatabaseClient['db'],
  } satisfies DatabaseClient;
}

describe('Form Templates API Guards & Validation (Unit)', () => {
  const servers: Awaited<ReturnType<typeof buildServer>>[] = [];

  afterEach(async () => {
    await Promise.all(servers.splice(0).map((s) => s.close()));
  });

  it('rejects editing a global template from a shop context', async () => {
    const globalTpl = {
      id: randomUUID(),
      shopId: null,
      scope: 'global',
      visibility: 'approved_global',
      sourceTemplateId: null,
      name: 'CCTV Cameras',
      slug: 'cctv-cameras',
      description: null,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const server = await buildServer({
      config,
      database: makeMockDb({ product_form_templates: [globalTpl] }),
    });
    servers.push(server);

    const res = await server.inject({
      method: 'PATCH',
      url: `/api/v1/admin/master-data/templates/${globalTpl.id}`,
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        cookie: `${SESSION_COOKIE_NAME}=${server.signCookie('valid-token')}`,
      },
      payload: { name: 'Mutated Global' },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('TEMPLATE_NOT_FOUND');
  });

  it('returns empty resolved form when no categories or templateId are specified', async () => {
    const server = await buildServer({ config, database: makeMockDb() });
    servers.push(server);

    const res = await server.inject({
      method: 'GET',
      url: '/api/v1/admin/master-data/product-form',
      headers: {
        host: 'localhost:3000',
        cookie: `${SESSION_COOKIE_NAME}=${server.signCookie('valid-token')}`,
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ appliedTemplates: [], fields: [] });
  });
});
