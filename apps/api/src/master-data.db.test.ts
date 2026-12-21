import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import {
  assignShopMembership,
  createDatabase,
  migrate,
  provisionAdminUser,
  type DatabaseClient,
} from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is required for PostgreSQL Master Data tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-master-data-test-secret-min-32-characters-long',
});

describe('Centralized Master Data & Super Admin Governance (PostgreSQL)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let shopAId: string;
  let shopBId: string;
  let shopBSlug: string;
  let ownerACookie: string;
  let ownerBCookie: string;
  let superCookie: string;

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
    const cookie = res.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!;
    return { user, cookie: `${SESSION_COOKIE_NAME}=${cookie.value}` };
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

    const ownerPerms = ['catalogue:manage', 'catalogue:read', 'admin:manage', 'shop:manage'];
    const ownerA = await loginAs(`md-a-${randomUUID()}@example.com`, ownerPerms);
    const ownerB = await loginAs(`md-b-${randomUUID()}@example.com`, ownerPerms);
    const superAdmin = await loginAs(`md-super-${randomUUID()}@example.com`, [
      'super_admin:manage',
    ]);
    ownerACookie = ownerA.cookie;
    ownerBCookie = ownerB.cookie;
    superCookie = superAdmin.cookie;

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
    shopAId = await createShop(ownerACookie, `md-a-${suffix}`);
    shopBSlug = `md-b-${suffix}`;
    shopBId = await createShop(ownerBCookie, shopBSlug);
    await assignShopMembership(database.db, {
      shopId: shopAId,
      userId: superAdmin.user.id,
      role: 'owner',
    });
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('keeps shop master data private by default, isolates across shops, and seeds global starter units', async () => {
    const unitsB = await req(
      'GET',
      '/api/v1/admin/master-data/units',
      ownerBCookie,
      undefined,
      shopBId,
    );
    expect(unitsB.statusCode).toBe(200);
    expect(
      unitsB
        .json()
        .items.some(
          (u: { slug: string; scope: string }) => u.slug === 'piece' && u.scope === 'global',
        ),
    ).toBe(true);

    const slug = `md-${randomUUID().slice(0, 6)}`;
    const unitA = (
      await req(
        'POST',
        '/api/v1/admin/master-data/units',
        ownerACookie,
        { name: `Spool ${slug}`, symbol: 'spl', slug: `u-${slug}` },
        shopAId,
      )
    ).json();
    const brandA = (
      await req(
        'POST',
        '/api/v1/admin/brands',
        ownerACookie,
        { name: `Brand ${slug}`, slug: `b-${slug}` },
        shopAId,
      )
    ).json();
    const catA = (
      await req(
        'POST',
        '/api/v1/admin/categories',
        ownerACookie,
        { name: `Cat ${slug}`, slug: `c-${slug}` },
        shopAId,
      )
    ).json();
    const modelA = (
      await req(
        'POST',
        '/api/v1/admin/master-data/models',
        ownerACookie,
        {
          name: `Model ${slug}`,
          slug: `m-${slug}`,
          brandId: brandA.id,
          categoryId: catA.id,
          modelNumber: 'M-100',
        },
        shopAId,
      )
    ).json();
    const parentAttrA = (
      await req(
        'POST',
        '/api/v1/admin/master-data/attributes',
        ownerACookie,
        {
          name: `Series ${slug}`,
          slug: `series-${slug}`,
          valueType: 'select',
          options: [{ value: 'pro', label: 'Pro' }],
        },
        shopAId,
      )
    ).json();
    const attrA = (
      await req(
        'POST',
        '/api/v1/admin/master-data/attributes',
        ownerACookie,
        {
          name: `Resolution ${slug}`,
          slug: `a-${slug}`,
          valueType: 'select',
          unitId: unitA.id,
          options: [{ value: '4mp', label: '4 MP' }],
          conditionalRule: {
            dependsOnAttributeSlug: parentAttrA.slug,
            operator: 'eq',
            value: 'pro',
          },
        },
        shopAId,
      )
    ).json();
    expect(attrA.scope).toBe('shop');
    expect(attrA.visibility).toBe('private');

    // Circular conditional rule must be rejected with 400
    const cycleAttr = await req(
      'POST',
      '/api/v1/admin/master-data/attributes',
      ownerACookie,
      {
        name: `Cycle ${slug}`,
        slug: `cycle-${slug}`,
        valueType: 'text',
        conditionalRule: {
          dependsOnAttributeSlug: `cycle-${slug}`,
          operator: 'eq',
          value: 'x',
        },
      },
      shopAId,
    );
    expect(cycleAttr.statusCode).toBe(400);

    // Category attribute assignment + product linkage using shop A's unit, model, and compatible models
    const assignRes = await req(
      'PUT',
      `/api/v1/admin/master-data/categories/${catA.id}/attributes`,
      ownerACookie,
      {
        items: [
          { attributeId: parentAttrA.id, isRequired: false, sortOrder: 0 },
          { attributeId: attrA.id, isRequired: true, sortOrder: 1 },
        ],
      },
      shopAId,
    );
    expect(assignRes.statusCode).toBe(200);
    expect(assignRes.json().items).toHaveLength(2);

    const prodA = await req(
      'POST',
      '/api/v1/admin/products',
      ownerACookie,
      {
        name: `Cam ${slug}`,
        slug: `p-${slug}`,
        brandId: brandA.id,
        categoryIds: [catA.id],
        modelId: modelA.id,
        unitId: unitA.id,
        compatibleModelIds: [modelA.id],
        mrpPaise: 5000,
        offerPricePaise: 4000,
      },
      shopAId,
    );
    expect(prodA.statusCode).toBe(201);
    expect(prodA.json().modelId).toBe(modelA.id);
    expect(prodA.json().compatibleModelIds).toEqual([modelA.id]);

    const patchProdA = await req(
      'PATCH',
      `/api/v1/admin/products/${prodA.json().id}`,
      ownerACookie,
      {
        specifications: {
          [`series-${slug}`]: 'pro',
          [`a-${slug}`]: '4mp',
          protocols: ['onvif', 'rtsp'],
          customNote: 'Indoor metal housing',
        },
        compatibleModelIds: [],
      },
      shopAId,
    );
    expect(patchProdA.statusCode).toBe(200);
    expect(patchProdA.json().specifications).toEqual({
      [`series-${slug}`]: 'pro',
      [`a-${slug}`]: '4mp',
      protocols: ['onvif', 'rtsp'],
      customNote: 'Indoor metal housing',
    });
    expect(patchProdA.json().compatibleModelIds).toEqual([]);

    // Shop B cannot read, mutate, or reference Shop A's private model, unit, or attribute
    const modelsB = await req(
      'GET',
      '/api/v1/admin/master-data/models',
      ownerBCookie,
      undefined,
      shopBId,
    );
    expect(modelsB.json().items.some((m: { id: string }) => m.id === modelA.id)).toBe(false);
    expect(
      (
        await req(
          'PATCH',
          `/api/v1/admin/master-data/models/${modelA.id}`,
          ownerBCookie,
          { name: 'Stolen' },
          shopBId,
        )
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await req(
          'POST',
          '/api/v1/admin/products',
          ownerBCookie,
          {
            name: 'Cross',
            slug: `px-${slug}`,
            modelId: modelA.id,
            unitId: unitA.id,
            mrpPaise: 1000,
            offerPricePaise: 900,
          },
          shopBId,
        )
      ).statusCode,
    ).toBe(404);
    expect(
      (await req('GET', '/api/v1/admin/super-master-data/pending', ownerACookie)).statusCode,
    ).toBe(403);
  });

  it('supports explicit sharing, Super Admin global promotion, canonical duplicate linking, and global brand public filtering', async () => {
    const suffix = randomUUID().slice(0, 6);
    const brandA = (
      await req(
        'POST',
        '/api/v1/admin/brands',
        ownerACookie,
        { name: `Hik ${suffix}`, slug: `hik-${suffix}` },
        shopAId,
      )
    ).json();
    const brandB = (
      await req(
        'POST',
        '/api/v1/admin/brands',
        ownerBCookie,
        { name: `Hikvision Co ${suffix}`, slug: `hikvision-co-${suffix}` },
        shopBId,
      )
    ).json();
    const catGlobal = (
      await req('POST', '/api/v1/admin/super-master-data/categories', superCookie, {
        name: `Surveillance ${suffix}`,
        slug: `surv-${suffix}`,
      })
    ).json();

    expect(
      (
        await req(
          'POST',
          `/api/v1/admin/master-data/brand/${brandA.id}/share`,
          ownerACookie,
          undefined,
          shopAId,
        )
      ).json().visibility,
    ).toBe('shared_pending');
    const pending = await req('GET', '/api/v1/admin/super-master-data/pending', superCookie);
    expect(pending.statusCode).toBe(200);
    expect(
      pending
        .json()
        .items.some(
          (i: { id: string; shopId?: unknown }) => i.id === brandA.id && i.shopId === undefined,
        ),
    ).toBe(true);

    const promote = await req(
      'POST',
      `/api/v1/admin/super-master-data/brand/${brandA.id}/review`,
      superCookie,
      { action: 'promote_global' },
    );
    expect(promote.statusCode).toBe(200);
    const globalBrandId = promote.json().canonicalId as string;
    expect(globalBrandId).toBeTruthy();
    expect(globalBrandId).not.toBe(brandA.id);

    // Link Shop B's duplicate label to canonical global brand without mutating Shop B label
    const linked = await req(
      'POST',
      `/api/v1/admin/super-master-data/brand/${brandB.id}/review`,
      superCookie,
      { action: 'link_canonical', canonicalId: globalBrandId },
    );
    expect(linked.statusCode).toBe(200);
    expect(linked.json().canonicalId).toBe(globalBrandId);

    // Shop B publishes a product using the promoted global brand + global category; public API exposes only Shop B's published usage
    const pubProd = await req(
      'POST',
      '/api/v1/admin/products',
      ownerBCookie,
      {
        name: `Global Brand Cam ${suffix}`,
        slug: `gb-cam-${suffix}`,
        brandId: globalBrandId,
        categoryIds: [catGlobal.id],
        status: 'published',
        mrpPaise: 9000,
        offerPricePaise: 8500,
        images: [
          { url: 'https://example.com/1.jpg', isPrimary: true },
          { url: 'https://example.com/2.jpg' },
        ],
      },
      shopBId,
    );
    expect(pubProd.statusCode).toBe(201);

    const pubBrandsB = await server.inject({
      method: 'GET',
      url: `/api/v1/public/brands?shopSlug=${shopBSlug}`,
    });
    expect(pubBrandsB.statusCode).toBe(200);
    expect(pubBrandsB.json().some((b: { id: string }) => b.id === globalBrandId)).toBe(true);

    const pubCatsB = await server.inject({
      method: 'GET',
      url: `/api/v1/public/categories?shopSlug=${shopBSlug}`,
    });
    expect(pubCatsB.statusCode).toBe(200);
    expect(pubCatsB.json().some((c: { id: string }) => c.id === catGlobal.id)).toBe(true);
  });
});
