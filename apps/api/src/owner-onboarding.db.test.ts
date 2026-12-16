import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import {
  createDatabase,
  migrate,
  type DatabaseClient,
  type EmailDeliveryPort,
} from '@palnadu/persistence';
import type { InjectOptions } from 'fastify';
import { buildServer, GUEST_SESSION_COOKIE_NAME, SESSION_COOKIE_NAME } from './server.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is required for PostgreSQL onboarding E2E tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  PUBLIC_APP_URL: 'https://smartquote.example.test',
  SESSION_SECRET: 'palnadu-onboarding-e2e-test-secret-at-least-32-chars',
  SESSION_TTL_HOURS: '2',
});

describe('End-to-End Shop Owner Journey & Tenant Isolation (PostgreSQL)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  const sentEmails: Array<{ to: string; subject: string; text: string }> = [];
  const emailPort: EmailDeliveryPort = {
    async send(message) {
      sentEmails.push(message);
      return { sent: true, provider: 'webhook' };
    },
  };

  function req(
    method: 'GET' | 'POST' | 'PUT' | 'PATCH',
    url: string,
    cookie?: string,
    payload?: InjectOptions['payload'],
  ) {
    return server.inject({
      method,
      url,
      headers: {
        host: 'localhost:3001',
        ...(method !== 'GET' ? { origin: 'http://localhost:3001' } : {}),
        ...(cookie ? { cookie } : {}),
      },
      ...(payload !== undefined ? { payload } : {}),
    });
  }

  beforeAll(async () => {
    database = createDatabase(config);
    const migrationsFolder = resolve(
      dirname(fileURLToPath(import.meta.url)),
      '../../../packages/persistence/drizzle',
    );
    await migrate(database.db, { migrationsFolder });
    server = await buildServer({ config, database, email: emailPort });
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('completes owner registration, verification, profile setup, storefront quoting, tenant isolation, and password recovery', async () => {
    const suffix = randomUUID().slice(0, 8);
    const ownerEmail = `owner-${suffix}@shop.test`;
    const shopSlug = `smart-shop-${suffix}`;

    const reg = await req('POST', '/api/v1/owner/auth/register', undefined, {
      name: 'Ravi Kumar',
      email: ownerEmail,
      pin: '482915',
      shopName: `Ravi Electronics ${suffix}`,
      shopSlug,
      contactPhone: '+91 9876543210',
      registeredAddress: 'MG Road, Vijayawada',
      acceptTerms: true,
      termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
      privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
    });
    expect(reg.statusCode).toBe(201);
    const regCookieVal = reg.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!.value;
    let ownerCookie = `${SESSION_COOKIE_NAME}=${regCookieVal}`;

    // Verify email from captured transactional email token
    const verifyMsg = sentEmails.find(
      (m) => m.to === ownerEmail && m.text.includes('verify-email'),
    );
    const verifyToken = new URL(verifyMsg!.text.match(/https:\/\/[^\s]+/)![0]).searchParams.get(
      'token',
    )!;
    const verifyRes = await req('POST', '/api/v1/owner/auth/verify-email', undefined, {
      token: verifyToken,
    });
    expect(verifyRes.statusCode).toBe(200);

    // Portal separation check
    const adminPortalAttempt = await req('POST', '/api/v1/admin/auth/login', undefined, {
      email: ownerEmail,
      pin: '482915',
      portal: 'platform_admin',
    });
    expect(adminPortalAttempt.statusCode).toBe(403);
    expect(adminPortalAttempt.json().error.code).toBe('PORTAL_MISMATCH');

    // Update user profile + shop branding & auto-issue
    const profRes = await req('PATCH', '/api/v1/admin/auth/profile', ownerCookie, {
      name: 'Ravi K.',
    });
    expect(profRes.statusCode).toBe(200);
    expect(profRes.json().name).toBe('Ravi K.');

    const settingsRes = await req('PUT', '/api/v1/admin/settings/company', ownerCookie, {
      tradingName: 'Ravi Smart Systems',
      logoUrl: 'https://cdn.example.test/ravi-logo.png',
      autoIssueQuotations: true,
      responseTimeframe: 'Within 1 hour',
    });
    expect(settingsRes.statusCode).toBe(200);

    // Create category & priced product
    const catRes = await req('POST', '/api/v1/admin/categories', ownerCookie, {
      name: `Cameras ${suffix}`,
      slug: `cameras-${suffix}`,
    });
    expect(catRes.statusCode).toBe(201);
    const categoryId = catRes.json().id;

    const prodRes = await req('POST', '/api/v1/admin/products', ownerCookie, {
      name: `4MP Dome Camera ${suffix}`,
      slug: `dome-cam-${suffix}`,
      unit: 'piece',
      status: 'published',
      categoryIds: [categoryId],
      mrpPaise: 500000,
      offerPricePaise: 420000,
      images: [
        {
          url: 'https://cdn.example.test/dome-front.jpg',
          altText: 'Dome camera front view',
          sortOrder: 0,
          isPrimary: true,
          rightsStatus: 'verified_commercial',
        },
        {
          url: 'https://cdn.example.test/dome-side.jpg',
          altText: 'Dome camera side view',
          sortOrder: 1,
          isPrimary: false,
          rightsStatus: 'verified_commercial',
        },
      ],
    });
    expect(prodRes.statusCode).toBe(201);
    const productId = prodRes.json().id;

    // Public storefront checks: branding displayed, private prices omitted
    const pubShop = await req('GET', `/api/v1/public/shop?shopSlug=${shopSlug}`);
    expect(pubShop.statusCode).toBe(200);
    expect(pubShop.json().tradingName).toBe('Ravi Smart Systems');
    expect(pubShop.json().logoUrl).toBe('https://cdn.example.test/ravi-logo.png');

    const pubProds = await req('GET', `/api/v1/public/products?shopSlug=${shopSlug}`);
    expect(pubProds.statusCode).toBe(200);
    expect(pubProds.json().items).toHaveLength(1);
    expect(pubProds.body).not.toContain('420000');
    expect(pubProds.body).not.toContain('mrpPaise');

    // Customer submits quotation enquiry & reads PDF
    const enquiry = await req('POST', `/api/v1/public/enquiries?shopSlug=${shopSlug}`, undefined, {
      customerName: 'Sita Devi',
      customerEmail: 'sita@customer.test',
      customerPhone: '+91 9988776655',
      items: [{ itemType: 'catalogue', productId, quantity: 2 }],
    });
    expect(enquiry.statusCode).toBe(201);
    expect(enquiry.json().status).toBe('issued');
    const guestCookieObj = enquiry.cookies.find((c) =>
      c.name.startsWith(GUEST_SESSION_COOKIE_NAME),
    );
    const guestCookie = `${guestCookieObj!.name}=${guestCookieObj!.value}`;

    const guestQuotes = await req(
      'GET',
      `/api/v1/public/guest/quotations?shopSlug=${shopSlug}`,
      guestCookie,
    );
    expect(guestQuotes.statusCode).toBe(200);
    expect(guestQuotes.json().quotations).toHaveLength(1);
    const quoteId = guestQuotes.json().quotations[0].id;

    const pdfRes = await req(
      'GET',
      `/api/v1/public/guest/quotations/${quoteId}/pdf?shopSlug=${shopSlug}`,
      guestCookie,
    );
    expect(pdfRes.statusCode).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    // Second shop tenant isolation check
    const regB = await req('POST', '/api/v1/owner/auth/register', undefined, {
      name: 'Other Owner',
      email: `owner-b-${suffix}@shop.test`,
      pin: '739164',
      shopName: `Other Shop ${suffix}`,
      shopSlug: `other-shop-${suffix}`,
      acceptTerms: true,
      termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
      privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
    });
    expect(regB.statusCode).toBe(201);
    const cookieB = `${SESSION_COOKIE_NAME}=${regB.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!.value}`;
    const crossQuotes = await req('GET', '/api/v1/admin/quotations', cookieB);
    expect(crossQuotes.statusCode).toBe(200);
    expect(crossQuotes.json().items).toHaveLength(0);

    // 3 consecutive failed PIN attempts lock login, then OTP reset unlocks and rotates sessions
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const fail = await req('POST', '/api/v1/admin/auth/login', undefined, {
        email: ownerEmail,
        pin: '000001',
        portal: 'owner',
      });
      expect(fail.statusCode).toBe(401);
    }
    const thirdFail = await req('POST', '/api/v1/admin/auth/login', undefined, {
      email: ownerEmail,
      pin: '000002',
      portal: 'owner',
    });
    expect(thirdFail.statusCode).toBe(423);
    expect(thirdFail.json().error.code).toBe('ACCOUNT_LOCKED');

    await req('POST', '/api/v1/owner/auth/pin-reset/request-otp', undefined, { email: ownerEmail });
    const otpMsg = sentEmails.find((m) => m.to === ownerEmail && m.text.includes('6-digit OTP'));
    const otp = otpMsg!.text.match(/\b(\d{6})\b/)![1]!;
    const resetRes = await req('POST', '/api/v1/owner/auth/pin-reset/confirm', undefined, {
      email: ownerEmail,
      otp,
      newPin: '852963',
    });
    expect(resetRes.statusCode).toBe(200);

    const revokedMe = await req('GET', '/api/v1/admin/auth/me', ownerCookie);
    expect(revokedMe.statusCode).toBe(401);

    const relogin = await req('POST', '/api/v1/admin/auth/login', undefined, {
      email: ownerEmail,
      pin: '852963',
      portal: 'owner',
    });
    expect(relogin.statusCode).toBe(200);
    ownerCookie = `${SESSION_COOKIE_NAME}=${relogin.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!.value}`;
    const okMe = await req('GET', '/api/v1/admin/auth/me', ownerCookie);
    expect(okMe.statusCode).toBe(200);
  });
});
