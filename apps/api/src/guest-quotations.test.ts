import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseServerConfig } from '@palnadu/server-config';
import { DEFAULT_SHOP_ID, DEFAULT_SHOP_SLUG, type DatabaseClient } from '@palnadu/persistence';
import { buildServer, GUEST_SESSION_COOKIE_NAME } from './server.js';

const DEFAULT_PUBLIC_SHOP = {
  id: DEFAULT_SHOP_ID,
  slug: DEFAULT_SHOP_SLUG,
  name: 'Palnadu Smart Pricing',
  isDefault: true,
};

function mockPublicShopSelect() {
  return {
    from: () => ({
      where: () => ({ limit: () => [DEFAULT_PUBLIC_SHOP] }),
    }),
  };
}

const config = parseServerConfig({
  DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'test-session-secret-that-is-at-least-32-chars-long',
  WHATSAPP_AUTO_DISPATCH_ENABLED: 'false',
});

describe('Guest Quotations API security & isolation', () => {
  const servers: Awaited<ReturnType<typeof buildServer>>[] = [];

  afterEach(async () => {
    await Promise.all(servers.splice(0).map((s) => s.close()));
  });

  it('registers guest quotation endpoints in OpenAPI without email/recovery routes', async () => {
    const db = { close: vi.fn(), ping: vi.fn(), db: {} } as unknown as DatabaseClient;
    const server = await buildServer({ config, database: db });
    servers.push(server);

    const doc = (await server.inject({ method: 'GET', url: '/api/v1/openapi.json' })).json();
    expect(doc.paths['/api/v1/public/guest/quotations']?.get).toBeDefined();
    expect(doc.paths['/api/v1/public/guest/profile']?.patch).toBeDefined();
    expect(doc.paths['/api/v1/public/guest/quotations/{id}/email']?.patch).toBeDefined();
    expect(doc.paths['/api/v1/public/guest/email/verify-request']).toBeUndefined();
    expect(doc.paths['/api/v1/public/guest/recovery/request']).toBeUndefined();
    expect(doc.paths['/api/v1/public/guest/access/consume']).toBeUndefined();
  });

  it('returns empty guest state when no guest cookie is present', async () => {
    const db = {
      close: vi.fn(),
      ping: vi.fn(),
      db: { select: vi.fn().mockImplementation(mockPublicShopSelect) },
    } as unknown as DatabaseClient;
    const server = await buildServer({ config, database: db });
    servers.push(server);

    const res = await server.inject({ method: 'GET', url: '/api/v1/public/guest/quotations' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ profile: null, quotations: [] });
    expect(res.headers['cache-control']).toBe('private, no-store');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['x-robots-tag']).toBe('noindex, nofollow');
  });

  it('sets Secure, HttpOnly, SameSite=Lax persistent guest cookie in production', async () => {
    const prodConfig = parseServerConfig({
      DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog',
      LOG_LEVEL: 'silent',
      NODE_ENV: 'production',
      PUBLIC_APP_URL: 'https://shop.palnadusmart.in',
      SESSION_SECRET: 'prod-super-secure-secret-value-at-least-32-chars',
    });
    const sessionRow = {
      id: randomUUID(),
      sessionTokenHash: 'h',
      customerName: 'Prod Guest',
      customerEmail: null,
      customerPhone: null,
      verifiedEmail: null,
      emailVerifiedAt: null,
      expiresAt: new Date(Date.now() + 86_400_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const db = {
      close: vi.fn(),
      ping: vi.fn(),
      db: {
        select: vi.fn().mockImplementation(mockPublicShopSelect),
        insert: vi.fn().mockReturnValue({
          values: () => ({ returning: () => [sessionRow] }),
        }),
        update: vi.fn().mockReturnValue({
          set: () => ({ where: () => ({ returning: () => [sessionRow] }) }),
        }),
      },
    } as unknown as DatabaseClient;

    const server = await buildServer({ config: prodConfig, database: db });
    servers.push(server);

    const res = await server.inject({
      method: 'PATCH',
      url: '/api/v1/public/guest/profile',
      headers: {
        host: 'api.palnadusmart.in',
        origin: 'https://shop.palnadusmart.in',
      },
      payload: { customerName: 'Prod Guest' },
    });
    expect(res.statusCode).toBe(200);
    const setCookie = res.headers['set-cookie'];
    const cookieHeader = Array.isArray(setCookie) ? setCookie[0] : String(setCookie || '');
    expect(cookieHeader).toContain('palnadu_guest_session=');
    expect(cookieHeader).toContain('HttpOnly');
    expect(cookieHeader).toContain('Secure');
    expect(cookieHeader).toContain('SameSite=Lax');
    expect(cookieHeader).toContain('Max-Age=2592000');
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it('rejects guest cookie state-changing requests missing Origin or Referer with 403 CSRF_ERROR', async () => {
    const db = { close: vi.fn(), ping: vi.fn(), db: {} } as unknown as DatabaseClient;
    const server = await buildServer({ config, database: db });
    servers.push(server);

    const res = await server.inject({
      method: 'PATCH',
      url: '/api/v1/public/guest/profile',
      headers: {
        host: '127.0.0.1:3001',
        cookie: `${GUEST_SESSION_COOKIE_NAME}=${server.signCookie('guest-token-123')}`,
      },
      payload: { customerName: 'Test' },
    });
    expect(res.statusCode).toBe(403);
    expect(res.json()).toMatchObject({ error: { code: 'CSRF_ERROR' } });
  });

  it('rejects tampered guest session cookie on protected guest endpoints with 401', async () => {
    const db = {
      close: vi.fn(),
      ping: vi.fn(),
      db: { select: vi.fn().mockImplementation(mockPublicShopSelect) },
    } as unknown as DatabaseClient;
    const server = await buildServer({ config, database: db });
    servers.push(server);

    const res = await server.inject({
      method: 'GET',
      url: `/api/v1/public/guest/quotations/${randomUUID()}/pdf`,
      headers: {
        cookie: `${GUEST_SESSION_COOKIE_NAME}=tampered-unsigned-value`,
      },
    });
    expect(res.statusCode).toBe(401);
  });

  it('does not allow PDF download before quotation is issued (returns 409 QUOTATION_NOT_ISSUED)', async () => {
    const guestSession = {
      id: randomUUID(),
      shopId: DEFAULT_SHOP_ID,
      sessionTokenHash: 'hash',
      customerName: 'Buyer',
      customerEmail: null,
      customerPhone: null,
      verifiedEmail: null,
      emailVerifiedAt: null,
      expiresAt: new Date(Date.now() + 86_400_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const quoteId = randomUUID();
    const submittedQuote = {
      id: quoteId,
      referenceNumber: 'ENQ-20261215-PRIV',
      customerName: 'Buyer',
      customerEmail: null,
      customerPhone: null,
      customerNotes: null,
      status: 'submitted',
      deliveryStatus: 'not_applicable',
      deliveryProviderId: null,
      deliveryError: null,
      deliveryAttempts: 0,
      lastDeliveryAttemptAt: null,
      guestSessionId: guestSession.id,
      subtotalPaise: 50000,
      discountTotalPaise: 0,
      grandTotalPaise: 50000,
      companySnapshot: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const db = {
      close: vi.fn(),
      ping: vi.fn(),
      db: {
        select: vi
          .fn()
          .mockReturnValueOnce(mockPublicShopSelect())
          .mockReturnValueOnce({
            from: () => ({ where: () => ({ limit: () => [guestSession] }) }),
          })
          .mockReturnValueOnce({
            from: () => ({ where: () => ({ limit: () => [submittedQuote] }) }),
          })
          .mockReturnValueOnce({
            from: () => ({
              where: () => ({
                orderBy: () => [
                  {
                    id: randomUUID(),
                    quotationId: quoteId,
                    productId: randomUUID(),
                    productName: 'Cam',
                    productSlug: 'cam',
                    variantId: null,
                    variantModel: null,
                    sku: null,
                    unit: 'piece',
                    quantity: 1,
                    mrpPaise: 50000,
                    offerPricePaise: 50000,
                    discountType: 'none',
                    discountValue: 0,
                    discountAmountPaise: 0,
                    finalUnitPricePaise: 50000,
                    lineTotalPaise: 50000,
                    createdAt: new Date(),
                  },
                ],
              }),
            }),
          }),
      },
    } as unknown as DatabaseClient;

    const server = await buildServer({ config, database: db });
    servers.push(server);

    const pdfRes = await server.inject({
      method: 'GET',
      url: `/api/v1/public/guest/quotations/${quoteId}/pdf`,
      headers: {
        cookie: `${GUEST_SESSION_COOKIE_NAME}=${server.signCookie('valid-guest-token')}`,
      },
    });
    expect(pdfRes.statusCode).toBe(409);
    expect(pdfRes.json()).toMatchObject({ error: { code: 'QUOTATION_NOT_ISSUED' } });
  });
});
