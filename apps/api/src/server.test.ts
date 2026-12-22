import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorResponseSchema, ReadinessResponseSchema } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import { buildServer, LOGGER_REDACT_PATHS } from './server.js';
import type { DatabaseClient } from '@palnadu/persistence';

const config = parseServerConfig({
  DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
});

function createMockDatabase(overrides: Partial<DatabaseClient> = {}): DatabaseClient {
  return {
    close: vi.fn(),
    ping: vi.fn().mockResolvedValue(undefined),
    verifySchemaCompatibility: vi.fn().mockResolvedValue({
      status: 'compatible',
      compatible: true,
      appliedCount: 32,
      expectedCount: 32,
      pendingTags: [],
      aheadCount: 0,
      hashMismatches: [],
      orderViolations: [],
      missingTables: [],
      missingColumns: [],
      incompatibleSchemaChanges: [],
    }),
    db: {} as unknown as DatabaseClient['db'],
    ...overrides,
  };
}

describe('API foundation', () => {
  const servers: Awaited<ReturnType<typeof buildServer>>[] = [];

  afterEach(async () => {
    await Promise.all(servers.splice(0).map((server) => server.close()));
  });

  it('serves health and readiness using the shared response contracts', async () => {
    const database = createMockDatabase();
    const server = await buildServer({ config, database });
    servers.push(server);

    const health = await server.inject({ method: 'GET', url: '/api/v1/health' });
    const readiness = await server.inject({ method: 'GET', url: '/api/v1/ready' });

    expect(health.statusCode).toBe(200);
    expect(health.json()).toEqual({ status: 'ok' });
    expect(health.headers['cache-control']).toBe('private, no-cache, no-store, must-revalidate');
    expect(health.headers['server-timing']).toMatch(/app;dur=\d+(\.\d+)?/);
    expect(readiness.statusCode).toBe(200);
    expect(readiness.json()).toEqual({ status: 'ready' });
    expect(database.ping).toHaveBeenCalledOnce();
  });

  it('returns a safe error response when the database is unavailable', async () => {
    const database = createMockDatabase({
      ping: vi.fn().mockRejectedValue(new Error('secret connection detail')),
    });
    const server = await buildServer({ config, database });
    servers.push(server);

    const response = await server.inject({ method: 'GET', url: '/api/v1/ready' });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toMatchObject({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'Service is not ready',
      },
    });
    expect(response.body).not.toContain('secret connection detail');
  });

  it('returns 503 without leaking schema diagnostics when DB migrations are behind or corrupted', async () => {
    const behindDb = createMockDatabase({
      verifySchemaCompatibility: vi.fn().mockResolvedValue({
        status: 'behind',
        compatible: false,
        appliedCount: 28,
        expectedCount: 32,
        pendingTags: [
          '0028_products_specifications_gin_idx',
          '0029_phase1_multi_business_foundation',
        ],
        aheadCount: 0,
        hashMismatches: [],
        orderViolations: [],
        missingTables: ['shop_enabled_categories'],
        missingColumns: ['products.product_role'],
        incompatibleSchemaChanges: [],
      }),
    });
    const behindServer = await buildServer({ config, database: behindDb });
    servers.push(behindServer);

    const behindRes = await behindServer.inject({ method: 'GET', url: '/api/v1/ready' });
    expect(behindRes.statusCode).toBe(503);
    expect(ApiErrorResponseSchema.safeParse(behindRes.json()).success).toBe(true);
    expect(behindRes.json()).toMatchObject({
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Service is not ready' },
    });
    expect(behindRes.body).not.toContain('0028_products_specifications_gin_idx');
    expect(behindRes.body).not.toContain('shop_enabled_categories');
    expect(behindRes.body).not.toContain('product_role');

    const corruptedDb = createMockDatabase({
      verifySchemaCompatibility: vi.fn().mockResolvedValue({
        status: 'corrupted',
        compatible: false,
        appliedCount: 32,
        expectedCount: 32,
        pendingTags: [],
        aheadCount: 0,
        hashMismatches: [
          {
            tag: '0029_phase1_multi_business_foundation',
            expectedHash: 'expected-sha256',
            actualHash: 'tampered-sha256',
            appliedId: 30,
          },
        ],
        orderViolations: [],
        missingTables: [],
        missingColumns: [],
        incompatibleSchemaChanges: [],
      }),
    });
    const corruptedServer = await buildServer({ config, database: corruptedDb });
    servers.push(corruptedServer);

    const corruptedRes = await corruptedServer.inject({ method: 'GET', url: '/api/v1/ready' });
    expect(corruptedRes.statusCode).toBe(503);
    expect(ApiErrorResponseSchema.safeParse(corruptedRes.json()).success).toBe(true);
    expect(corruptedRes.body).not.toContain('tampered-sha256');
  });

  it('allows ahead_compatible additive schema, rejects incompatible_ahead, and blocks missing verifier in production', async () => {
    const aheadDb = createMockDatabase({
      verifySchemaCompatibility: vi.fn().mockResolvedValue({
        status: 'ahead_compatible',
        compatible: true,
        appliedCount: 33,
        expectedCount: 32,
        pendingTags: [],
        aheadCount: 1,
        hashMismatches: [],
        orderViolations: [],
        missingTables: [],
        missingColumns: [],
        incompatibleSchemaChanges: [],
      }),
    });
    const aheadServer = await buildServer({ config, database: aheadDb });
    servers.push(aheadServer);

    const okRes = await aheadServer.inject({ method: 'GET', url: '/api/v1/ready' });
    expect(okRes.statusCode).toBe(200);
    expect(ReadinessResponseSchema.safeParse(okRes.json()).success).toBe(true);
    expect(okRes.json()).toEqual({ status: 'ready' });

    const incompatibleAheadDb = createMockDatabase({
      verifySchemaCompatibility: vi.fn().mockResolvedValue({
        status: 'incompatible_ahead',
        compatible: false,
        appliedCount: 33,
        expectedCount: 32,
        pendingTags: [],
        aheadCount: 0,
        hashMismatches: [],
        orderViolations: [],
        missingTables: [],
        missingColumns: [],
        incompatibleSchemaChanges: ['Unsupported extra column products.breaking_col'],
      }),
    });
    const incompatServer = await buildServer({ config, database: incompatibleAheadDb });
    servers.push(incompatServer);
    const incompatRes = await incompatServer.inject({ method: 'GET', url: '/api/v1/ready' });
    expect(incompatRes.statusCode).toBe(503);
    expect(ApiErrorResponseSchema.safeParse(incompatRes.json()).success).toBe(true);
    expect(incompatRes.body).not.toContain('breaking_col');

    const prodConfig = parseServerConfig({
      DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog',
      LOG_LEVEL: 'silent',
      NODE_ENV: 'production',
      SESSION_SECRET: 'production-only-test-session-secret-min-32-characters',
    });
    const noVerifierDb = {
      close: vi.fn(),
      ping: vi.fn().mockResolvedValue(undefined),
      db: {},
    } as unknown as DatabaseClient;
    const prodServer = await buildServer({ config: prodConfig, database: noVerifierDb });
    servers.push(prodServer);

    const prodRes = await prodServer.inject({ method: 'GET', url: '/api/v1/ready' });
    expect(prodRes.statusCode).toBe(503);
  });

  it('exposes an OpenAPI document derived from registered routes', async () => {
    const server = await buildServer({
      config,
      database: createMockDatabase(),
    });
    servers.push(server);

    const response = await server.inject({ method: 'GET', url: '/api/v1/openapi.json' });
    const document = response.json();

    expect(response.statusCode).toBe(200);
    expect(document.paths['/api/v1/health'].get.responses['200']).toBeDefined();
    expect(document.paths['/api/v1/admin/auth/login'].post.responses['200']).toBeDefined();
    expect(document.paths['/api/v1/admin/auth/logout'].post.responses['200']).toBeDefined();
    expect(document.paths['/api/v1/admin/auth/me'].get.responses['200']).toBeDefined();
    expect(document.paths['/api/v1/admin/auth/profile'].patch.responses['200']).toBeDefined();
    expect(document.paths['/api/v1/owner/auth/register'].post.responses['201']).toBeDefined();
    expect(
      document.paths['/api/v1/owner/auth/forgot-password'].post.responses['200'],
    ).toBeDefined();
    expect(document.paths['/api/v1/owner/auth/reset-password'].post.responses['200']).toBeDefined();
    expect(document.paths['/api/v1/owner/auth/verify-email'].post.responses['200']).toBeDefined();
    expect(
      document.paths['/api/v1/owner/auth/resend-verification'].post.responses['200'],
    ).toBeDefined();
  });

  it('returns the shared error contract for unknown routes', async () => {
    const server = await buildServer({
      config,
      database: createMockDatabase(),
    });
    servers.push(server);

    const response = await server.inject({ method: 'GET', url: '/missing' });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
      },
    });
  });

  it('accepts only bounded safe request identifiers', async () => {
    const server = await buildServer({
      config,
      database: createMockDatabase(),
    });

    servers.push(server);

    const valid = await server.inject({
      method: 'GET',
      url: '/missing',
      headers: { 'x-request-id': 'client-request-123' },
    });
    const invalid = await server.inject({
      method: 'GET',
      url: '/missing',
      headers: { 'x-request-id': 'sensitive value' },
    });

    expect(valid.json().error.requestId).toBe('client-request-123');
    expect(invalid.json().error.requestId).not.toBe('sensitive value');
    expect(invalid.json().error.requestId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('defines comprehensive redaction paths for sensitive credentials and tokens', async () => {
    const server = await buildServer({ config, database: createMockDatabase() });
    servers.push(server);

    expect(LOGGER_REDACT_PATHS).toContain('*.password');
    expect(LOGGER_REDACT_PATHS).toContain('*.passwordHash');
    expect(LOGGER_REDACT_PATHS).toContain('*.secret');
    expect(LOGGER_REDACT_PATHS).toContain('*.sessionSecret');
    expect(LOGGER_REDACT_PATHS).toContain('*.sessionToken');
    expect(LOGGER_REDACT_PATHS).toContain('*.token');
    expect(LOGGER_REDACT_PATHS).toContain('req.headers.authorization');
    expect(LOGGER_REDACT_PATHS).toContain('req.headers.cookie');
    expect(LOGGER_REDACT_PATHS).toContain('req.headers["x-api-key"]');
    expect(LOGGER_REDACT_PATHS).toContain('res.headers["set-cookie"]');
  });

  it('does not expose retired inventory or integrations routes', async () => {
    const server = await buildServer({ config, database: createMockDatabase() });
    servers.push(server);

    const inv = await server.inject({ method: 'GET', url: '/api/v1/admin/inventory/config' });
    const intAdmin = await server.inject({
      method: 'GET',
      url: '/api/v1/admin/integrations/connectors',
    });
    const intWebhook = await server.inject({
      method: 'POST',
      url: '/api/v1/integrations/webhook/00000000-0000-0000-0000-000000000000',
    });

    expect(inv.statusCode).toBe(404);
    expect(intAdmin.statusCode).toBe(404);
    expect(intWebhook.statusCode).toBe(404);
  });

  it('includes sanitized fieldErrors in validation error responses', async () => {
    const server = await buildServer({ config, database: createMockDatabase() });
    servers.push(server);

    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      payload: { email: 'not-an-email', password: '' },
    });

    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.message).toBe('Request could not be processed');
    expect(Array.isArray(body.error.details?.fieldErrors)).toBe(true);
    expect(body.error.details.fieldErrors.some((f: { field: string }) => f.field === 'email')).toBe(
      true,
    );
  });
});
