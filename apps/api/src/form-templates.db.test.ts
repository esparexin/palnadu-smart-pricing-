import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS, type FormTemplateDto } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import {
  createDatabase,
  migrate,
  provisionAdminUser,
  type DatabaseClient,
} from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is required for PostgreSQL Form Templates tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-form-templates-test-secret-min-32-chars',
});

describe('Product Form Templates & Dynamic Validation (PostgreSQL)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let shopAId: string;
  let shopBId: string;
  let ownerACookie: string;
  let ownerBCookie: string;

  async function loginAs(email: string, permissions: string[]) {
    const password = 'TestPassword123!';
    await provisionAdminUser(database.db, { email, name: email, password, permissions });
    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      headers: { host: 'localhost:3001' },
      payload: { email, password },
    });
    const cookie = res.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!;
    return `${SESSION_COOKIE_NAME}=${cookie.value}`;
  }

  function req(
    method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    url: string,
    cookie: string,
    payload?: unknown,
    shopId?: string,
  ) {
    return server.inject({
      method,
      url,
      headers: {
        host: 'localhost:3001',
        ...(method !== 'GET' ? { origin: 'http://localhost:3001' } : {}),
        cookie,
        ...(shopId ? { 'x-shop-id': shopId } : {}),
      },
      ...(payload !== undefined ? { payload: payload as Record<string, unknown> } : {}),
    });
  }

  beforeAll(async () => {
    database = createDatabase(config);
    await migrate(database.db, {
      migrationsFolder: resolve(
        dirname(fileURLToPath(import.meta.url)),
        '../../../packages/persistence/drizzle',
      ),
    });
    server = await buildServer({ config, database });
    const perms = ['catalogue:manage', 'catalogue:read', 'admin:manage', 'shop:manage'];
    ownerACookie = await loginAs(`tpl-a-${randomUUID()}@example.com`, perms);
    ownerBCookie = await loginAs(`tpl-b-${randomUUID()}@example.com`, perms);

    const createShop = async (cookie: string, slug: string) => {
      const r = await req('POST', '/api/v1/admin/shops', cookie, {
        name: slug,
        slug,
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      });
      return r.json().id as string;
    };
    const suffix = randomUUID().slice(0, 6);
    shopAId = await createShop(ownerACookie, `tpl-a-${suffix}`);
    shopBId = await createShop(ownerBCookie, `tpl-b-${suffix}`);
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('seeds all 9 predefined global templates with separated CCTV classification', async () => {
    const res = await req(
      'GET',
      '/api/v1/admin/master-data/templates?scope=global',
      ownerACookie,
      undefined,
      shopAId,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json() as { items: FormTemplateDto[]; total: number };
    expect(body.total).toBe(9);

    const slugs = body.items.map((t) => t.slug);
    expect(slugs).toEqual(
      expect.arrayContaining([
        'cctv-cameras',
        'dvr-nvr-xvr',
        'cctv-accessories-power-connectors',
        'laptops-desktops',
        'laptop-spare-parts',
        'mobiles-mobile-spare-parts',
        'printers-printer-spare-parts',
        'networking-equipment',
        'other-custom-products',
      ]),
    );

    const cctv = body.items.find((t) => t.slug === 'cctv-cameras')!;
    const fieldSlugs = cctv.fields.map((f) => f.attribute.slug);
    expect(fieldSlugs).toEqual(
      expect.arrayContaining([
        'camera-shape',
        'camera-movement',
        'camera-connectivity',
        'power-supply',
      ]),
    );
    const connectivity = cctv.fields.find((f) => f.attribute.slug === 'camera-connectivity')!;
    expect(connectivity.attribute.valueType).toBe('multi_select');
    expect(connectivity.attribute.options.map((o) => o.value)).toEqual(
      expect.arrayContaining(['bnc', 'ethernet-ip', 'wi-fi', 'sim-4g-5g']),
    );
  });

  it('duplicates and customizes global template for Shop A without mutating global or Shop B', async () => {
    const listRes = await req(
      'GET',
      '/api/v1/admin/master-data/templates?scope=global',
      ownerACookie,
      undefined,
      shopAId,
    );
    const cctvGlobal = (listRes.json().items as FormTemplateDto[]).find(
      (t) => t.slug === 'cctv-cameras',
    )!;

    // Shop cannot mutate global template directly
    const patchGlobal = await req(
      'PATCH',
      `/api/v1/admin/master-data/templates/${cctvGlobal.id}`,
      ownerACookie,
      { name: 'Hacked Global' },
      shopAId,
    );
    expect(patchGlobal.statusCode).toBe(404);

    // Shop A duplicates global CCTV template and assigns it to the global CCTV category
    const cctvCatId = cctvGlobal.assignedCategoryIds[0]!;
    const dupRes = await req(
      'POST',
      `/api/v1/admin/master-data/templates/${cctvGlobal.id}/duplicate`,
      ownerACookie,
      { name: 'Shop A Custom CCTV', slug: 'shop-a-cctv', categoryIds: [cctvCatId] },
      shopAId,
    );
    expect(dupRes.statusCode).toBe(201);
    const shopATpl = dupRes.json() as FormTemplateDto;
    expect(shopATpl.scope).toBe('shop');
    expect(shopATpl.sourceTemplateId).toBe(cctvGlobal.id);
    expect(shopATpl.fields.length).toBe(cctvGlobal.fields.length);
    // Reuses exact master attribute IDs
    expect(shopATpl.fields[0]!.attributeId).toBe(cctvGlobal.fields[0]!.attributeId);

    // Shop B cannot access Shop A's template and still sees only global template for CCTV category
    const shopBRead = await req(
      'GET',
      `/api/v1/admin/master-data/templates/${shopATpl.id}`,
      ownerBCookie,
      undefined,
      shopBId,
    );
    expect(shopBRead.statusCode).toBe(404);

    const resolvedA = await req(
      'GET',
      `/api/v1/admin/master-data/product-form?categoryIds=${cctvCatId}`,
      ownerACookie,
      undefined,
      shopAId,
    );
    const resolvedB = await req(
      'GET',
      `/api/v1/admin/master-data/product-form?categoryIds=${cctvCatId}`,
      ownerBCookie,
      undefined,
      shopBId,
    );
    expect(resolvedA.json().appliedTemplates[0].id).toBe(shopATpl.id);
    expect(resolvedB.json().appliedTemplates[0].id).toBe(cctvGlobal.id);
  });

  it('allows incomplete drafts, rejects invalid field values, and enforces required fields on publish', async () => {
    const listRes = await req(
      'GET',
      '/api/v1/admin/master-data/templates?scope=global',
      ownerBCookie,
      undefined,
      shopBId,
    );
    const cctvGlobal = (listRes.json().items as FormTemplateDto[]).find(
      (t) => t.slug === 'cctv-cameras',
    )!;
    const cctvCatId = cctvGlobal.assignedCategoryIds[0]!;

    // 1. Invalid supplied type on draft is rejected
    const badDraft = await req(
      'POST',
      '/api/v1/admin/products',
      ownerBCookie,
      {
        name: 'Bad Draft Camera',
        slug: `bad-draft-${randomUUID().slice(0, 6)}`,
        categoryIds: [cctvCatId],
        status: 'draft',
        specifications: { 'ir-night-vision-range': 'thirty' },
      },
      shopBId,
    );
    expect(badDraft.statusCode).toBe(400);
    expect(badDraft.json().error.code).toBe('INVALID_SPECIFICATIONS');

    // 2. Incomplete draft with valid partial specs succeeds
    const goodDraft = await req(
      'POST',
      '/api/v1/admin/products',
      ownerBCookie,
      {
        name: 'Incomplete Draft Camera',
        slug: `draft-cam-${randomUUID().slice(0, 6)}`,
        categoryIds: [cctvCatId],
        status: 'draft',
        specifications: { 'camera-shape': 'dome', legacyKey: 'keep-me' },
      },
      shopBId,
    );
    expect(goodDraft.statusCode).toBe(201);
    const prodId = goodDraft.json().id as string;

    // Add 2 images so only specification validation gates publish
    for (let i = 0; i < 2; i += 1) {
      await req(
        'POST',
        `/api/v1/admin/products/${prodId}/images`,
        ownerBCookie,
        { url: `https://example.com/cam-${i}.jpg`, sortOrder: i, isPrimary: i === 0 },
        shopBId,
      );
    }

    // 3. Publish fails when required fields (movement, connectivity, power, resolution) are missing
    const badPub = await req(
      'PATCH',
      `/api/v1/admin/products/${prodId}`,
      ownerBCookie,
      { status: 'published' },
      shopBId,
    );
    expect(badPub.statusCode).toBe(400);
    expect(badPub.json().error.code).toBe('INVALID_SPECIFICATIONS');

    // 4. Hybrid connectivity ['ethernet-ip', 'wi-fi'] requires wifi-band on publish
    const missingWifi = await req(
      'PATCH',
      `/api/v1/admin/products/${prodId}`,
      ownerBCookie,
      {
        status: 'published',
        specifications: {
          'camera-shape': 'dome',
          'camera-movement': 'fixed',
          'camera-connectivity': ['ethernet-ip', 'wi-fi'],
          'power-supply': ['12v-dc', 'poe'],
          resolution: '4mp',
          legacyKey: 'keep-me',
        },
      },
      shopBId,
    );
    expect(missingWifi.statusCode).toBe(400);
    expect(missingWifi.json().error.message).toContain('Wi-Fi Band');

    // 5. Complete hybrid specs pass publish and preserve legacyKey
    const goodPub = await req(
      'PATCH',
      `/api/v1/admin/products/${prodId}`,
      ownerBCookie,
      {
        status: 'published',
        specifications: {
          'camera-shape': 'dome',
          'camera-movement': 'fixed',
          'camera-connectivity': ['ethernet-ip', 'wi-fi'],
          'wifi-band': 'dual-band',
          'power-supply': ['12v-dc', 'poe'],
          resolution: '4mp',
          legacyKey: 'keep-me',
        },
      },
      shopBId,
    );
    expect(goodPub.statusCode).toBe(200);
    expect(goodPub.json().specifications).toEqual(
      expect.objectContaining({ 'wifi-band': 'dual-band', legacyKey: 'keep-me' }),
    );
  });
});
