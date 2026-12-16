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
  permissions: ['catalogue:manage'],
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

describe('Catalogue Product Pricing Validation', () => {
  const servers: Awaited<ReturnType<typeof buildServer>>[] = [];

  afterEach(async () => {
    await Promise.all(servers.splice(0).map((s) => s.close()));
  });

  it('rejects POST /products when discount rules fail', async () => {
    const db: DatabaseClient = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: {
        select: () => ({
          from: (table: unknown) => {
            const name = (table as Record<symbol, unknown>)[Symbol.for('drizzle:Name')];
            return {
              innerJoin: () => ({
                where: () => ({
                  limit: async () => AUTH_ROW,
                  orderBy: async () => (name === 'shop_memberships' ? SHOP_MEMBERSHIP_ROW : []),
                }),
              }),
              where: () => ({ limit: async () => [] }),
            };
          },
        }),
      } as unknown as DatabaseClient['db'],
    };
    const server = await buildServer({ config, database: db });
    servers.push(server);

    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/products',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        cookie: `${SESSION_COOKIE_NAME}=${server.signCookie('valid-token')}`,
      },
      payload: {
        name: 'Bad Discount Product',
        slug: 'bad-discount-product',
        unit: 'piece',
        mrpPaise: 10000,
        offerPricePaise: 8000,
        discountType: 'fixed',
        discountValue: 9000,
      },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ error: { code: 'INVALID_PRICING' } });
  });

  it('rejects PATCH /products/:id when merged base pricing invalidates an inheriting variant', async () => {
    const productId = randomUUID();
    const existingProduct = {
      id: productId,
      name: 'Camera',
      slug: 'camera',
      mrpPaise: 20000,
      offerPricePaise: 15000,
      discountType: 'none',
      discountValue: 0,
      status: 'draft',
    };
    const inheritingVariant = {
      id: randomUUID(),
      productId,
      sku: 'CAM-1',
      model: 'Base',
      options: {},
      mrpPaise: null, // inherits product MRP
      offerPricePaise: 18000, // valid against 20000, invalid if product MRP lowered to 16000
      discountType: null,
      discountValue: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const db: DatabaseClient = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: {
        select: () => ({
          from: (table: unknown) => {
            const name = (table as Record<symbol, unknown>)[Symbol.for('drizzle:Name')];
            return {
              innerJoin: () => ({
                where: () => ({
                  limit: async () => AUTH_ROW,
                  orderBy: async () => (name === 'shop_memberships' ? SHOP_MEMBERSHIP_ROW : []),
                }),
              }),
              where: () => ({
                limit: async () => (name === 'products' ? [existingProduct] : []),
                orderBy: async () => (name === 'product_variants' ? [inheritingVariant] : []),
              }),
            };
          },
        }),
      } as unknown as DatabaseClient['db'],
    };
    const server = await buildServer({ config, database: db });
    servers.push(server);

    const res = await server.inject({
      method: 'PATCH',
      url: `/api/v1/admin/products/${productId}`,
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        cookie: `${SESSION_COOKIE_NAME}=${server.signCookie('valid-token')}`,
      },
      payload: {
        mrpPaise: 16000,
      },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ error: { code: 'INVALID_PRICING' } });
  });
});
