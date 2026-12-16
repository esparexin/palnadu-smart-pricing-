import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import {
  assignShopMembership,
  createDatabase,
  DEFAULT_SHOP_ID,
  migrate,
  provisionAdminUser,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { InjectOptions } from 'fastify';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is required for PostgreSQL shops integration tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-shops-test-session-secret-at-least-32-chars-long',
  SESSION_TTL_HOURS: '2',
});

describe('Admin Shops Foundation (PostgreSQL Integration)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let ownerACookie: string;
  let ownerBCookie: string;
  let readOnlyCookie: string;
  let operatorACookie: string;

  function req(
    method: 'GET' | 'POST' | 'PATCH',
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

  async function loginAs(email: string, permissions: string[]) {
    const password = 'TestPassword123!';
    const user = await provisionAdminUser(database.db, {
      email,
      name: email,
      password,
      permissions,
    });
    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      headers: { host: 'localhost:3001' },
      payload: { email, password },
    });
    const cookie = res.cookies.find((c) => c.name === SESSION_COOKIE_NAME);
    return { user, cookie: `${SESSION_COOKIE_NAME}=${cookie!.value}` };
  }

  beforeAll(async () => {
    database = createDatabase(config);
    const migrationsFolder = resolve(
      dirname(fileURLToPath(import.meta.url)),
      '../../../packages/persistence/drizzle',
    );
    await migrate(database.db, { migrationsFolder });
    server = await buildServer({ config, database });

    const ownerA = await loginAs(`owner-a-${randomUUID()}@example.com`, ['shop:manage']);
    const ownerB = await loginAs(`owner-b-${randomUUID()}@example.com`, ['shop:manage']);
    const reader = await loginAs(`reader-${randomUUID()}@example.com`, ['catalogue:read']);
    const operator = await loginAs(`op-${randomUUID()}@example.com`, ['shop:manage']);
    ownerACookie = ownerA.cookie;
    ownerBCookie = ownerB.cookie;
    readOnlyCookie = reader.cookie;
    operatorACookie = operator.cookie;

    await assignShopMembership(database.db, {
      shopId: DEFAULT_SHOP_ID,
      userId: operator.user.id,
      role: 'operator',
    });
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('rejects unauthenticated and unauthorized access cleanly', async () => {
    const unauth = await req('GET', '/api/v1/admin/shops');
    expect(unauth.statusCode).toBe(401);

    const forbidden = await req('GET', '/api/v1/admin/shops', readOnlyCookie);
    expect(forbidden.statusCode).toBe(403);

    const missingOrigin = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/shops',
      headers: { host: 'localhost:3001', cookie: ownerACookie },
      payload: { name: 'CSRF Test', slug: 'csrf-test', acceptTerms: true },
    });
    expect(missingOrigin.statusCode).toBe(403);
    expect(missingOrigin.json().error.code).toBe('CSRF_ERROR');
  });

  it('validates reserved slugs, terms acceptance, and blocks privileged field injection', async () => {
    const reserved = await req('POST', '/api/v1/admin/shops', ownerACookie, {
      name: 'System API Shop',
      slug: 'api',
      acceptTerms: true,
    });
    expect(reserved.statusCode).toBe(400);

    const noTerms = await req('POST', '/api/v1/admin/shops', ownerACookie, {
      name: 'No Terms Shop',
      slug: `shop-${randomUUID().slice(0, 8)}`,
      acceptTerms: false,
    });
    expect(noTerms.statusCode).toBe(400);

    const badVersion = await req('POST', '/api/v1/admin/shops', ownerACookie, {
      name: 'Old Terms Shop',
      slug: `shop-${randomUUID().slice(0, 8)}`,
      acceptTerms: true,
      termsVersion: '1999-01-01',
    });
    expect(badVersion.statusCode).toBe(400);
    expect(badVersion.json().error.code).toBe('INVALID_TERMS_VERSION');

    const extraField = await req('POST', '/api/v1/admin/shops', ownerACookie, {
      name: 'Privilege Attempt',
      slug: `shop-${randomUUID().slice(0, 8)}`,
      acceptTerms: true,
      isDefault: true,
    });
    expect(extraField.statusCode).toBe(400);
  });

  it('creates shop + owner membership atomically, handles idempotency/conflicts, and isolates newly created shops', async () => {
    const slug = `shop-${randomUUID().slice(0, 8)}`;
    const idempotencyKey = randomUUID();

    // Owner A initially sees zero shops (newly provisioned user has no default-shop access)
    const before = await req('GET', '/api/v1/admin/shops', ownerACookie);
    expect(before.statusCode).toBe(200);
    expect(before.json().items).toHaveLength(0);

    // Owner A cannot access the seeded default shop directly
    const denyDefault = await req('GET', `/api/v1/admin/shops/${DEFAULT_SHOP_ID}`, ownerACookie);
    expect(denyDefault.statusCode).toBe(404);

    // Create new shop
    const createRes = await req('POST', '/api/v1/admin/shops', ownerACookie, {
      name: 'Guntur Solar Hub',
      slug,
      contactEmail: 'Owner@GunturSolar.in',
      acceptTerms: true,
      termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
      privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      idempotencyKey,
    });
    expect(createRes.statusCode).toBe(201);
    const created = createRes.json();
    expect(created.slug).toBe(slug);
    expect(created.isDefault).toBe(false);
    expect(created.membership).toEqual({ role: 'owner', status: 'active' });
    expect(created.termsAcceptedAt).toBeTruthy();

    // Idempotent replay with same key returns 200 and same shop
    const replay = await req('POST', '/api/v1/admin/shops', ownerACookie, {
      name: 'Guntur Solar Hub',
      slug,
      acceptTerms: true,
      idempotencyKey,
    });
    expect(replay.statusCode).toBe(200);
    expect(replay.json().id).toBe(created.id);

    // Another user cannot steal the same slug
    const dupSlug = await req('POST', '/api/v1/admin/shops', ownerBCookie, {
      name: 'Duplicate Shop',
      slug: slug.toUpperCase(),
      acceptTerms: true,
    });
    expect(dupSlug.statusCode).toBe(409);
    expect(dupSlug.json().error.code).toBe('SHOP_SLUG_CONFLICT');

    // Cross-shop isolation: Owner B cannot list, read, or update Owner A's shop
    const listB = await req('GET', '/api/v1/admin/shops', ownerBCookie);
    expect(listB.json().items.some((s: { id: string }) => s.id === created.id)).toBe(false);
    const getB = await req('GET', `/api/v1/admin/shops/${created.id}`, ownerBCookie);
    expect(getB.statusCode).toBe(404);
    const patchB = await req('PATCH', `/api/v1/admin/shops/${created.id}`, ownerBCookie, {
      name: 'Hijacked',
    });
    expect(patchB.statusCode).toBe(404);

    // Operator on default shop can read default shop, but cannot update profile (owner-only)
    const opGetDefault = await req(
      'GET',
      `/api/v1/admin/shops/${DEFAULT_SHOP_ID}`,
      operatorACookie,
    );
    expect(opGetDefault.statusCode).toBe(200);
    expect(opGetDefault.json().isDefault).toBe(true);
    const opPatchDefault = await req(
      'PATCH',
      `/api/v1/admin/shops/${DEFAULT_SHOP_ID}`,
      operatorACookie,
      { name: 'Unauthorized Rename' },
    );
    expect(opPatchDefault.statusCode).toBe(403);
  });
});
