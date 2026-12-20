import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseServerConfig } from '@palnadu/server-config';
import {
  DEFAULT_SHOP_ID,
  DiskStorageAdapter,
  MemoryStorageAdapter,
  type DatabaseClient,
} from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const config = parseServerConfig({
  DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'test-session-secret-that-is-at-least-32-chars-long',
});

function createMockDatabase(overrides: Partial<DatabaseClient> = {}): DatabaseClient {
  return {
    close: vi.fn(),
    ping: vi.fn().mockResolvedValue(undefined),
    db: {
      select: vi.fn(),
      execute: vi.fn(),
      insert: vi.fn(),
      update: vi.fn().mockReturnValue({
        set: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      }),
    } as unknown as DatabaseClient['db'],
    ...overrides,
  };
}

const SAMPLE_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

function mockAuthSession(
  mockDb: DatabaseClient,
  sessionId = randomUUID(),
  userId = randomUUID(),
  productId?: string,
) {
  const shopRow = {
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
  };
  if (productId) {
    vi.spyOn(mockDb.db, 'execute').mockResolvedValue([{ id: productId, status: 'draft' }] as never);
  }
  vi.spyOn(mockDb.db, 'select').mockReturnValue({
    from: vi.fn((table: unknown) => {
      const tableName = (table as Record<symbol, unknown> | null)?.[Symbol.for('drizzle:Name')];
      return {
        innerJoin: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue(tableName === 'shop_memberships' ? [shopRow] : []),
            limit: vi.fn().mockResolvedValue([
              {
                session: { id: sessionId, userId, expiresAt: new Date(Date.now() + 100000) },
                user: {
                  id: userId,
                  email: 'admin@palnadusmart.in',
                  name: 'Admin',
                  status: 'active',
                  permissions: ['catalogue:manage', 'admin:manage'],
                  createdAt: new Date(),
                  updatedAt: new Date(),
                },
              },
            ]),
          }),
        }),
        where: vi.fn(() => {
          const rows =
            tableName === 'products' && productId
              ? [{ id: productId, shopId: DEFAULT_SHOP_ID, status: 'draft' }]
              : [{ count: 0 }];
          return Object.assign(Promise.resolve(rows), {
            limit: vi.fn().mockResolvedValue(rows),
          });
        }),
      };
    }),
  } as never);
}

describe('Media Upload API', () => {
  const servers: Awaited<ReturnType<typeof buildServer>>[] = [];

  afterEach(async () => {
    await Promise.all(servers.splice(0).map((server) => server.close()));
  });

  it('rejects unauthenticated requests to /media/upload with 401', async () => {
    const server = await buildServer({ config, database: createMockDatabase() });
    servers.push(server);

    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/media/upload',
    });
    expect(res.statusCode).toBe(401);
  });

  it('rejects unauthenticated requests to /products/:id/images/upload with 401', async () => {
    const server = await buildServer({ config, database: createMockDatabase() });
    servers.push(server);

    const res = await server.inject({
      method: 'POST',
      url: `/api/v1/admin/products/${randomUUID()}/images/upload`,
    });
    expect(res.statusCode).toBe(401);
  });

  it('rejects upload when no file is attached in multipart form', async () => {
    const storage = new MemoryStorageAdapter();
    const mockDb = createMockDatabase();
    mockAuthSession(mockDb);

    const server = await buildServer({ config, database: mockDb, storage });
    servers.push(server);

    const boundary = '----TestBoundary123';
    const formPayload = Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="field"\r\n\r\nvalue\r\n--${boundary}--\r\n`,
    );

    const signedCookie = server.signCookie('valid-session-token');
    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/media/upload',
      headers: {
        'content-type': `multipart/form-data; boundary=${boundary}`,
        host: 'localhost:3000',
        cookie: `${SESSION_COOKIE_NAME}=${signedCookie}`,
      },
      payload: formPayload,
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('BAD_REQUEST');
  });

  it('processes and uploads valid image file to storage', async () => {
    const storage = new MemoryStorageAdapter();
    const mockDb = createMockDatabase();
    mockAuthSession(mockDb);

    const server = await buildServer({ config, database: mockDb, storage });
    servers.push(server);

    const boundary = '----TestBoundary456';
    const formPayload = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="sample.png"\r\nContent-Type: image/png\r\n\r\n`,
      ),
      SAMPLE_PNG_BUFFER,
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const signedCookie = server.signCookie('valid-session-token');
    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/media/upload',
      headers: {
        'content-type': `multipart/form-data; boundary=${boundary}`,
        host: 'localhost:3000',
        cookie: `${SESSION_COOKIE_NAME}=${signedCookie}`,
      },
      payload: formPayload,
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.url).toBeDefined();
    expect(body.key).toMatch(new RegExp(`^shops/${DEFAULT_SHOP_ID}/products/\\d{8}/`));
    expect(body.contentType).toBe('image/webp');
    expect(body.width).toBe(1);
    expect(body.height).toBe(1);
  });

  it('uploads product image and binds to product record', async () => {
    const productId = randomUUID();
    const storage = new MemoryStorageAdapter();

    const mockDb = createMockDatabase();
    mockAuthSession(mockDb, undefined, undefined, productId);

    vi.spyOn(mockDb.db, 'insert').mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([
          {
            id: randomUUID(),
            productId,
            url: `https://storage.local/products/${productId}/test.webp`,
            altText: 'Sample camera photo',
            sortOrder: 0,
            isPrimary: true,
            variantId: null,
            rightsStatus: 'manual_upload',
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ]),
      }),
    } as never);

    const server = await buildServer({ config, database: mockDb, storage });
    servers.push(server);

    const boundary = '----TestBoundaryProd';
    const formPayload = Buffer.concat([
      Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="sample.png"\r\nContent-Type: image/png\r\n\r\n`,
      ),
      SAMPLE_PNG_BUFFER,
      Buffer.from(
        `\r\n--${boundary}\r\nContent-Disposition: form-data; name="altText"\r\n\r\nSample camera photo`,
      ),
      Buffer.from(
        `\r\n--${boundary}\r\nContent-Disposition: form-data; name="isPrimary"\r\n\r\ntrue`,
      ),
      Buffer.from(`\r\n--${boundary}--\r\n`),
    ]);

    const signedCookie = server.signCookie('valid-session-token');
    const res = await server.inject({
      method: 'POST',
      url: `/api/v1/admin/products/${productId}/images/upload`,
      headers: {
        'content-type': `multipart/form-data; boundary=${boundary}`,
        host: 'localhost:3000',
        cookie: `${SESSION_COOKIE_NAME}=${signedCookie}`,
      },
      payload: formPayload,
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body.productId).toBe(productId);
    expect(body.isPrimary).toBe(true);
    expect(body.altText).toBe('Sample camera photo');
  });

  it('serves uploaded disk images with cross-origin headers and blocks traversal', async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'palnadu-media-'));
    try {
      const storage = new DiskStorageAdapter(tmpDir, 'http://127.0.0.1:3000/api/v1/media/files');
      const uploaded = await storage.upload(
        'shops/s1/products/p1/cam.webp',
        SAMPLE_PNG_BUFFER,
        'image/webp',
      );
      expect(uploaded.url).toBe(
        'http://127.0.0.1:3000/api/v1/media/files/shops/s1/products/p1/cam.webp',
      );

      const server = await buildServer({
        config,
        database: createMockDatabase(),
        storage,
      });
      servers.push(server);

      const okRes = await server.inject({
        method: 'GET',
        url: '/api/v1/media/files/shops/s1/products/p1/cam.webp',
      });
      expect(okRes.statusCode).toBe(200);
      expect(okRes.headers['content-type']).toBe('image/webp');
      expect(okRes.headers['cross-origin-resource-policy']).toBe('cross-origin');
      expect(okRes.headers['access-control-allow-origin']).toBe('*');
      expect(okRes.rawPayload).toEqual(SAMPLE_PNG_BUFFER);

      const badTraversal = await server.inject({
        method: 'GET',
        url: '/api/v1/media/files/..%2Fpackage.json',
      });
      expect(badTraversal.statusCode).toBe(404);

      const badExt = await server.inject({
        method: 'GET',
        url: '/api/v1/media/files/shops/s1/secret.txt',
      });
      expect(badExt.statusCode).toBe(404);
    } finally {
      await rm(tmpDir, { recursive: true, force: true });
    }
  });
});
