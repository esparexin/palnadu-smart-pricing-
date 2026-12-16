import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import {
  assignShopMembership,
  createCategory,
  createDatabase,
  createProduct,
  eq,
  MemoryStorageAdapter,
  migrate,
  provisionAdminUser,
  shopMemberships,
  shops,
  type DatabaseClient,
} from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is required for PostgreSQL tenant isolation tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-tenant-isolation-secret-at-least-32-chars-long',
});

describe('Multi-Shop Tenant Isolation — Catalogue, Imports & Media (PostgreSQL)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let shopAId: string;
  let shopBId: string;
  let shopBSlug: string;
  let ownerACookie: string;
  let ownerBCookie: string;
  let superAdminInAOnlyCookie: string;
  let multiShopCookie: string;
  let noShopCookie: string;
  let suspendedShopId: string;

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

  function req(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    url: string,
    cookie?: string,
    payload?: unknown,
    shopId?: string,
  ) {
    return server.inject({
      method,
      url,
      headers: {
        host: 'localhost:3001',
        ...(method !== 'GET' ? { origin: 'http://localhost:3001' } : {}),
        ...(cookie ? { cookie } : {}),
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
    server = await buildServer({ config, database, storage: new MemoryStorageAdapter() });

    const perms = ['catalogue:manage', 'catalogue:read', 'pricing:manage', 'shop:manage'];
    const ownerA = await loginAs(`iso-a-${randomUUID()}@example.com`, perms);
    const ownerB = await loginAs(`iso-b-${randomUUID()}@example.com`, perms);
    const superAdmin = await loginAs(`iso-super-${randomUUID()}@example.com`, [
      'super_admin:manage',
      'admin:manage',
      ...perms,
    ]);
    const multiUser = await loginAs(`iso-multi-${randomUUID()}@example.com`, perms);
    const noShop = await loginAs(`iso-none-${randomUUID()}@example.com`, perms);

    ownerACookie = ownerA.cookie;
    ownerBCookie = ownerB.cookie;
    superAdminInAOnlyCookie = superAdmin.cookie;
    multiShopCookie = multiUser.cookie;
    noShopCookie = noShop.cookie;

    const createShop = async (cookie: string, slug: string) => {
      const r = await req('POST', '/api/v1/admin/shops', cookie, {
        name: slug,
        slug,
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      });
      expect(r.statusCode).toBe(201);
      return r.json().id as string;
    };

    const suffix = randomUUID().slice(0, 6);
    shopBSlug = `shop-b-${suffix}`;
    shopAId = await createShop(ownerACookie, `shop-a-${suffix}`);
    shopBId = await createShop(ownerBCookie, shopBSlug);
    suspendedShopId = await createShop(ownerBCookie, `shop-susp-${suffix}`);

    await assignShopMembership(database.db, {
      shopId: shopAId,
      userId: superAdmin.user.id,
      role: 'owner',
    });
    await assignShopMembership(database.db, {
      shopId: shopAId,
      userId: multiUser.user.id,
      role: 'owner',
    });
    await assignShopMembership(database.db, {
      shopId: shopBId,
      userId: multiUser.user.id,
      role: 'operator',
    });
    await database.db
      .update(shops)
      .set({ status: 'suspended' })
      .where(eq(shops.id, suspendedShopId));
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('enforces active shop context, denies Super Admin private bypass, and handles multi/no/suspended memberships', async () => {
    expect((await req('GET', '/api/v1/admin/products', noShopCookie)).statusCode).toBe(403);
    const multiMissing = await req('GET', '/api/v1/admin/products', multiShopCookie);
    expect(multiMissing.statusCode).toBe(400);
    expect(multiMissing.json().error.code).toBe('SHOP_CONTEXT_REQUIRED');
    expect(
      (await req('GET', '/api/v1/admin/products', ownerACookie, undefined, 'not-a-uuid'))
        .statusCode,
    ).toBe(400);
    expect(
      (await req('GET', '/api/v1/admin/products', ownerACookie, undefined, shopBId)).statusCode,
    ).toBe(403);
    expect(
      (await req('GET', '/api/v1/admin/products', ownerBCookie, undefined, suspendedShopId))
        .statusCode,
    ).toBe(403);
    // Super Admin in Shop A CANNOT access Shop B private products without active membership in Shop B
    expect(
      (await req('GET', '/api/v1/admin/products', superAdminInAOnlyCookie, undefined, shopBId))
        .statusCode,
    ).toBe(403);
    expect(
      (await req('GET', '/api/v1/admin/products', superAdminInAOnlyCookie, undefined, shopAId))
        .statusCode,
    ).toBe(200);
    // Inactive membership denied
    const suspUser = await loginAs(`iso-inact-${randomUUID()}@example.com`, ['catalogue:read']);
    await assignShopMembership(database.db, {
      shopId: shopAId,
      userId: suspUser.user.id,
      role: 'operator',
    });
    await database.db
      .update(shopMemberships)
      .set({ status: 'suspended' })
      .where(eq(shopMemberships.userId, suspUser.user.id));
    expect(
      (await req('GET', '/api/v1/admin/products', suspUser.cookie, undefined, shopAId)).statusCode,
    ).toBe(403);
  });

  it('allows identical slugs/SKUs across shops while rejecting cross-shop CRUD, FKs, imports, media, and public cache leaks', async () => {
    const slug = `cam-${randomUUID().slice(0, 6)}`;
    const brandA = (
      await req('POST', '/api/v1/admin/brands', ownerACookie, { name: `Brand ${slug}`, slug })
    ).json();
    const brandB = (
      await req(
        'POST',
        '/api/v1/admin/brands',
        ownerBCookie,
        { name: `Brand ${slug}`, slug },
        shopBId,
      )
    ).json();
    const catA = (
      await req('POST', '/api/v1/admin/categories', ownerACookie, { name: `Cat ${slug}`, slug })
    ).json();
    const catB = (
      await req(
        'POST',
        '/api/v1/admin/categories',
        ownerBCookie,
        { name: `Cat ${slug}`, slug },
        shopBId,
      )
    ).json();
    expect(brandA.id).not.toBe(brandB.id);

    const imgs = [
      { url: 'https://example.com/1.jpg', isPrimary: true },
      { url: 'https://example.com/2.jpg' },
    ];
    const prodA = (
      await req('POST', '/api/v1/admin/products', ownerACookie, {
        name: 'A Cam',
        slug,
        brandId: brandA.id,
        categoryIds: [catA.id],
        mrpPaise: 2000,
        offerPricePaise: 1500,
        status: 'published',
        images: imgs,
        variants: [{ sku: `SKU-${slug}` }],
      })
    ).json();
    const prodB = (
      await req(
        'POST',
        '/api/v1/admin/products',
        ownerBCookie,
        {
          name: 'B Cam',
          slug,
          brandId: brandB.id,
          categoryIds: [catB.id],
          mrpPaise: 3000,
          offerPricePaise: 2200,
          status: 'published',
          images: imgs,
          variants: [{ sku: `SKU-${slug}` }],
        },
        shopBId,
      )
    ).json();

    // Cross-shop reads/updates/deletes & FK references rejected
    expect(
      (await req('GET', `/api/v1/admin/brands/${brandA.id}`, ownerBCookie, undefined, shopBId))
        .statusCode,
    ).toBe(404);
    expect(
      (await req('GET', `/api/v1/admin/products/${prodA.id}`, ownerBCookie, undefined, shopBId))
        .statusCode,
    ).toBe(404);
    expect(
      (
        await req(
          'PATCH',
          `/api/v1/admin/products/${prodA.id}`,
          ownerBCookie,
          { name: 'Hijack' },
          shopBId,
        )
      ).statusCode,
    ).toBe(404);
    expect(
      (await req('DELETE', `/api/v1/admin/products/${prodA.id}`, ownerBCookie, undefined, shopBId))
        .statusCode,
    ).toBe(404);
    expect(
      (
        await req(
          'POST',
          '/api/v1/admin/products',
          ownerBCookie,
          { name: 'Cross', slug: `${slug}-x`, brandId: brandA.id },
          shopBId,
        )
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await req(
          'POST',
          '/api/v1/admin/categories',
          ownerBCookie,
          { name: 'CrossCat', slug: `${slug}-cc`, parentId: catA.id },
          shopBId,
        )
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await req(
          'POST',
          `/api/v1/admin/products/${prodB.id}/relationships`,
          ownerBCookie,
          { targetProductId: prodA.id, relationshipType: 'compatible' },
          shopBId,
        )
      ).statusCode,
    ).toBe(404);
    await expect(
      createProduct(database.db, shopBId, {
        name: 'Direct',
        slug: `${slug}-d`,
        brandId: brandA.id,
      }),
    ).rejects.toMatchObject({ code: 'BRAND_NOT_FOUND' });
    await expect(
      createCategory(database.db, shopBId, {
        name: 'DirectC',
        slug: `${slug}-dc`,
        parentId: catA.id,
      }),
    ).rejects.toMatchObject({ code: 'PARENT_NOT_FOUND' });

    // Import & Export isolation
    const crossPreview = await req(
      'POST',
      '/api/v1/admin/imports/preview',
      ownerBCookie,
      { mode: 'update_existing', csvContent: `product_id,selling_price_paise\n${prodA.id},100` },
      shopBId,
    );
    expect(crossPreview.json().invalidRows).toBe(1);
    const expB = await req(
      'POST',
      '/api/v1/admin/exports/products',
      ownerBCookie,
      { includePricing: false },
      shopBId,
    );
    expect(expB.payload).toContain('B Cam');
    expect(expB.payload).not.toContain('A Cam');

    // Public catalogue & revision isolation + zero private pricing leak
    const pubBBefore = await req('GET', `/api/v1/public/products?shopSlug=${shopBSlug}`);
    expect(pubBBefore.statusCode).toBe(200);
    expect(pubBBefore.json().items.map((p: { name: string }) => p.name)).toEqual(['B Cam']);
    expect((pubBBefore.json().items[0] as Record<string, unknown>).offerPricePaise).toBeUndefined();
    const revB1 = pubBBefore.headers['x-catalogue-revision'];

    await req('PATCH', `/api/v1/admin/products/${prodA.id}`, ownerACookie, {
      name: 'A Cam Updated',
    });
    const pubBAfter = await req('GET', `/api/v1/public/products?shopSlug=${shopBSlug}`);
    expect(pubBAfter.headers['x-catalogue-revision']).toBe(revB1);
    expect(
      (await req('GET', '/api/v1/public/products?shopSlug=nonexistent-shop-xyz')).statusCode,
    ).toBe(404);

    // Shop profile branding & sitemap listing isolation
    await req(
      'PATCH',
      `/api/v1/admin/shops/${shopBId}`,
      ownerBCookie,
      {
        tradingName: 'Shop B Brand',
        gstin: '36AABCB9999B1Z5',
        bankDetails: 'SECRET-BANK-ACCOUNT',
        contactEmail: 'shopb@example.com',
      },
      shopBId,
    );
    const pubShopB = await req('GET', `/api/v1/public/shop?shopSlug=${shopBSlug}`);
    expect(pubShopB.statusCode).toBe(200);
    expect(pubShopB.json().tradingName).toBe('Shop B Brand');
    expect(pubShopB.json().gstin).toBeUndefined();
    expect(pubShopB.json().bankDetails).toBeUndefined();

    expect(
      (await req('GET', `/api/v1/public/shop?shopSlug=shop-susp-${shopBSlug.slice(-6)}`))
        .statusCode,
    ).toBe(404);
    expect((await req('GET', '/api/v1/public/shop?shopSlug=nonexistent-shop-xyz')).statusCode).toBe(
      404,
    );

    // Empty active shop should not be listed in sitemap discovery until it publishes a product
    const emptyShopSlug = `empty-${shopBSlug.slice(-6)}`;
    await req('POST', '/api/v1/admin/shops', ownerBCookie, {
      name: 'Empty Shop',
      slug: emptyShopSlug,
      acceptTerms: true,
      termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
      privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
    });
    const publicShopsRes = await req('GET', '/api/v1/public/shops');
    expect(publicShopsRes.statusCode).toBe(200);
    const listedSlugs = (publicShopsRes.json().items as Array<{ slug: string }>).map((s) => s.slug);
    expect(listedSlugs).toContain(shopBSlug);
    expect(listedSlugs).not.toContain(emptyShopSlug);
    expect(listedSlugs).not.toContain(`shop-susp-${shopBSlug.slice(-6)}`);
  });
});
