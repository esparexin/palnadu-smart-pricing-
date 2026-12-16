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

const TEST_ADMIN = {
  id: randomUUID(),
  email: 'admin@palnadusmart.in',
  name: 'Admin',
  status: 'active' as const,
  permissions: ['catalogue:manage', 'catalogue:read', 'admin:manage'],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const AUTH_ROW = [
  {
    session: { id: randomUUID(), userId: TEST_ADMIN.id, expiresAt: new Date(Date.now() + 100000) },
    user: TEST_ADMIN,
  },
];

const SHOP_ROWS = [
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

function mockAdminSelect(auth = AUTH_ROW, extra: Record<string, unknown> = {}) {
  return vi.fn(() => ({
    from: (table: unknown) => {
      const name = (table as Record<symbol, unknown> | null)?.[Symbol.for('drizzle:Name')];
      return {
        innerJoin: () => ({
          where: () => ({
            limit: vi.fn().mockResolvedValue(auth),
            orderBy: vi.fn().mockResolvedValue(name === 'shop_memberships' ? SHOP_ROWS : []),
          }),
        }),
        where: () => Promise.resolve([]),
        ...extra,
      };
    },
  }));
}

function reqHeaders(server: { signCookie: (v: string) => string }) {
  return {
    host: 'localhost:3000',
    cookie: `${SESSION_COOKIE_NAME}=${server.signCookie('valid-token')}`,
  };
}

describe('Import & Export API Routes', () => {
  let server: Awaited<ReturnType<typeof buildServer>>;

  afterEach(async () => {
    if (server) await server.close();
  });

  it('rejects unauthorized access without session cookie', async () => {
    const db: DatabaseClient = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: { select: vi.fn() } as unknown as DatabaseClient['db'],
    };
    server = await buildServer({ config, database: db });
    const res = await server.inject({
      method: 'GET',
      url: '/api/v1/admin/imports/template',
    });
    expect(res.statusCode).toBe(401);
  });

  it('downloads the import template CSV', async () => {
    const db: DatabaseClient = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: {
        select: mockAdminSelect(),
      } as unknown as DatabaseClient['db'],
    };
    server = await buildServer({ config, database: db });
    const res = await server.inject({
      method: 'GET',
      url: '/api/v1/admin/imports/template',
      headers: reqHeaders(server),
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.payload).toContain('sku,name');
    expect(res.payload).not.toContain('cost_price_paise');
    expect(res.payload).not.toContain('min_selling_price_paise');
  });

  it('previews an import batch', async () => {
    const batchId = randomUUID();
    const db: DatabaseClient = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: {
        select: mockAdminSelect(),
        insert: vi.fn().mockReturnValue({
          values: () => ({
            returning: vi.fn().mockResolvedValue([
              {
                id: batchId,
                mode: 'create_only',
                totalRows: 1,
                validRows: 1,
                invalidRows: 0,
              },
            ]),
          }),
        }),
      } as unknown as DatabaseClient['db'],
    };
    server = await buildServer({ config, database: db });
    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/imports/preview',
      headers: reqHeaders(server),
      payload: {
        mode: 'create_only',
        csvContent: 'sku,name,mrp_paise,selling_price_paise\nSKU-1,Prod 1,1000,800',
        fileName: 'test.csv',
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.totalRows).toBe(1);
    expect(body.validRows).toBe(1);
    expect(body.batchId).toBe(batchId);
  });

  it('requires a fresh preview for legacy batches without verified targets', async () => {
    const batchId = randomUUID();
    const db: DatabaseClient = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: {
        transaction: (run: (tx: unknown) => Promise<unknown>) =>
          run({
            select: () => ({
              from: () => ({
                where: () => ({
                  for: async () => [{ id: batchId, status: 'previewing', templateVersion: 'v1' }],
                }),
              }),
            }),
          }),
        select: mockAdminSelect(),
      } as unknown as DatabaseClient['db'],
    };
    server = await buildServer({ config, database: db });
    const res = await server.inject({
      method: 'POST',
      url: `/api/v1/admin/imports/${batchId}/confirm`,
      headers: reqHeaders(server),
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toMatch(/fresh preview/);
  });

  it('exports products CSV', async () => {
    const db: DatabaseClient = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: {
        select: mockAdminSelect(AUTH_ROW, {
          leftJoin: () => ({
            leftJoin: () => ({
              where: () => ({
                orderBy: vi.fn().mockResolvedValue([
                  {
                    id: randomUUID(),
                    name: 'Widget X',
                    slug: 'widget-x',
                    status: 'published',
                    variantId: randomUUID(),
                    sku: 'WX-1',
                    brandName: 'Acme',
                    mrpPaise: 1000,
                    offerPricePaise: 800,
                  },
                ]),
              }),
            }),
          }),
        }),
      } as unknown as DatabaseClient['db'],
    };
    server = await buildServer({ config, database: db });
    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/exports/products',
      headers: reqHeaders(server),
      payload: { status: 'published', includePricing: true },
    });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.payload).toContain('Widget X');
    expect(res.payload).toContain('1000');
  });

  it('forbids pricing export for catalogue:read-only users while allowing non-pricing export', async () => {
    const readOnlyUser = { ...TEST_ADMIN, permissions: ['catalogue:read'] };
    const readAuthRow = [{ ...AUTH_ROW[0], user: readOnlyUser }];
    const db: DatabaseClient = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: {
        select: mockAdminSelect(readAuthRow, {
          leftJoin: () => ({
            leftJoin: () => ({
              where: () => ({ orderBy: vi.fn().mockResolvedValue([]) }),
            }),
          }),
        }),
      } as unknown as DatabaseClient['db'],
    };
    server = await buildServer({ config, database: db });

    const forbiddenRes = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/exports/products',
      headers: { ...reqHeaders(server), origin: 'http://localhost:3000' },
      payload: { includePricing: true },
    });
    expect(forbiddenRes.statusCode).toBe(403);

    const allowedRes = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/exports/products',
      headers: { ...reqHeaders(server), origin: 'http://localhost:3000' },
      payload: { includePricing: false },
    });
    expect(allowedRes.statusCode).toBe(200);
    expect(allowedRes.payload).not.toContain('mrp_paise');
  });

  it('allows pricing:manage users to export private pricing', async () => {
    const pricingUser = { ...TEST_ADMIN, permissions: ['catalogue:read', 'pricing:manage'] };
    const pricingAuthRow = [{ ...AUTH_ROW[0], user: pricingUser }];
    const db: DatabaseClient = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: {
        select: mockAdminSelect(pricingAuthRow, {
          leftJoin: () => ({
            leftJoin: () => ({
              where: () => ({ orderBy: vi.fn().mockResolvedValue([]) }),
            }),
          }),
        }),
      } as unknown as DatabaseClient['db'],
    };
    server = await buildServer({ config, database: db });

    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/exports/products',
      headers: { ...reqHeaders(server), origin: 'http://localhost:3000' },
      payload: { includePricing: true },
    });
    expect(res.statusCode).toBe(200);
    expect(res.payload).toContain('mrp_paise');
  });
});
