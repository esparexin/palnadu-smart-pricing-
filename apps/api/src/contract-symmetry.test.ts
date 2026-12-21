import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import type { DatabaseClient } from '@palnadu/persistence';
import * as persistence from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const config = parseServerConfig({
  DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'test-session-secret-that-is-at-least-32-chars-long',
});

function createAdminDatabase(): DatabaseClient {
  const adminUser = {
    id: randomUUID(),
    email: 'admin@palnadusmart.in',
    name: 'Admin',
    status: 'active' as const,
    permissions: Object.values(CANONICAL_PERMISSIONS),
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const authRow = [
    {
      session: {
        id: randomUUID(),
        userId: adminUser.id,
        expiresAt: new Date(Date.now() + 100000),
      },
      user: adminUser,
    },
  ];
  const shopRow = {
    shop: {
      id: persistence.DEFAULT_SHOP_ID,
      name: 'Default',
      slug: 'default',
      status: 'active',
      isDefault: true,
      categoriesConfigured: false,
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
  };
  const select = vi.fn().mockReturnValue({
    from: vi.fn((table: unknown) => {
      const tableName = (table as Record<symbol, unknown> | null)?.[Symbol.for('drizzle:Name')];
      if (tableName === 'shops') {
        return {
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([shopRow]) }),
          }),
        };
      }
      return {
        innerJoin: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue(authRow) }),
        }),
      };
    }),
  });
  return {
    db: { select } as unknown as DatabaseClient['db'],
    ping: vi.fn().mockResolvedValue(undefined),
    close: vi.fn().mockResolvedValue(undefined),
  };
}

describe('Backend Schema.parse contract symmetry regression', () => {
  let server: Awaited<ReturnType<typeof buildServer>> | undefined;

  afterEach(async () => {
    vi.restoreAllMocks();
    if (server) await server.close();
  });

  it('rejects invalid WhatsApp config payloads via WhatsAppConfigSchema.parse', async () => {
    const database = createAdminDatabase();
    vi.spyOn(persistence, 'getWhatsAppConfig').mockResolvedValue({
      invalidFieldOnly: true,
    } as unknown as Awaited<ReturnType<typeof persistence.getWhatsAppConfig>>);

    server = await buildServer({ config, database });
    const res = await server.inject({
      method: 'GET',
      url: '/api/v1/admin/whatsapp/config',
      headers: {
        host: 'localhost:3000',
        cookie: `${SESSION_COOKIE_NAME}=${server.signCookie('token')}`,
      },
    });
    expect(res.statusCode).toBe(500);
  });

  it('rejects invalid variant list payloads via VariantResponseSchema.parse', async () => {
    const database = createAdminDatabase();
    vi.spyOn(persistence, 'findProductById').mockResolvedValue({
      id: randomUUID(),
      shopId: persistence.DEFAULT_SHOP_ID,
    } as unknown as Awaited<ReturnType<typeof persistence.findProductById>>);
    vi.spyOn(persistence, 'listVariantsByProductId').mockResolvedValue([
      { id: 'not-a-uuid', productId: 'bad' },
    ] as unknown as Awaited<ReturnType<typeof persistence.listVariantsByProductId>>);

    server = await buildServer({ config, database });
    const res = await server.inject({
      method: 'GET',
      url: `/api/v1/admin/products/${randomUUID()}/variants`,
      headers: {
        host: 'localhost:3000',
        cookie: `${SESSION_COOKIE_NAME}=${server.signCookie('token')}`,
      },
    });
    expect(res.statusCode).toBe(500);
  });
});
