import path from 'node:path';
import Fastify, { LogController } from 'fastify';
import swagger from '@fastify/swagger';
import cors from '@fastify/cors';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  ZodTypeProvider,
} from 'fastify-type-provider-zod';
import {
  API_ERROR_CODES,
  ApiErrorResponseSchema,
  HealthResponseSchema,
  ReadinessResponseSchema,
  SMARTQUOTE_BRAND,
} from '@palnadu/contracts';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import type { ServerConfig } from '@palnadu/server-config';
import {
  createEmailDeliveryAdapter,
  createStorageAdapter,
  type DatabaseClient,
  type EmailDeliveryPort,
  type HybridImageDiscoveryService,
  type StoragePort,
} from '@palnadu/persistence';
import {
  authPlugin,
  createCsrfProtection,
  requireAdminAuth,
  requireAdminPermission,
  validateCsrfProtection,
  SESSION_COOKIE_NAME,
} from './auth/auth.plugin.js';
import { GUEST_SESSION_COOKIE_NAME } from './auth/auth.guards.js';
import { cataloguePlugin } from './catalogue/catalogue.plugin.js';
import { quotationsPlugin } from './quotations/quotations.plugin.js';
import { settingsPlugin } from './settings/settings.plugin.js';
import { shopsPlugin } from './shops/shops.plugin.js';
import { masterDataPlugin } from './master-data/master-data.plugin.js';
import { mediaPlugin } from './media/media.plugin.js';
import { importExportPlugin } from './import-export/import-export.plugin.js';
import { whatsappPlugin } from './whatsapp/whatsapp.plugin.js';
import { registerPerformanceHooks } from './performance.js';
import {
  extractRetryAfterSeconds,
  extractSafeFieldErrors,
  getErrorCode,
  getRequestId,
  isValidationError,
  LOGGER_REDACT_PATHS,
  resolveHttpErrorCode,
  resolveHttpErrorMessage,
  resolveHttpErrorStatus,
  serverErrorResponse as errorResponse,
} from './server-helpers.js';

export { LOGGER_REDACT_PATHS };

export interface ApiDependencies {
  config: ServerConfig;
  database: DatabaseClient;
  storage?: StoragePort;
  email?: EmailDeliveryPort;
  discoveryService?: HybridImageDiscoveryService;
}

export async function buildServer({
  config,
  database,
  storage,
  email,
  discoveryService,
}: ApiDependencies) {
  const uploadBaseDir = path.resolve(process.cwd(), 'uploads');
  const effectiveStorageDriver =
    config.storageDriver === 'memory' && config.nodeEnv === 'development'
      ? 'disk'
      : config.storageDriver;
  const mediaOrigin =
    config.nodeEnv === 'development' && !process.env.PUBLIC_APP_URL
      ? `http://127.0.0.1:${config.port}`
      : config.publicAppUrl;
  const effectiveStorage =
    storage ??
    createStorageAdapter({
      type: effectiveStorageDriver,
      baseDir: uploadBaseDir,
      baseUrl: `${mediaOrigin}/api/v1/media/files`,
      cloudinary: config.cloudinary,
    });
  const effectiveEmail = email ?? createEmailDeliveryAdapter(config.email);

  const app = Fastify({
    logger: {
      level: config.logLevel,
      redact: { paths: [...LOGGER_REDACT_PATHS], censor: '[REDACTED]' },
    },
    logController: new LogController({
      disableRequestLogging: true,
      requestIdLogLabel: 'requestId',
    }),
    genReqId: getRequestId,
    requestIdHeader: false,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.addHook('onClose', () => database.close());

  if (config.allowedOrigins && config.allowedOrigins.length > 0) {
    const originSet = new Set(
      config.allowedOrigins.map((o) => o.replace(/:(80|443)$/, '').toLowerCase()),
    );
    await app.register(cors, {
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        try {
          const normalized = new URL(origin).origin.replace(/:(80|443)$/, '').toLowerCase();
          if (originSet.has(normalized)) return cb(null, true);
        } catch {
          /* reject */
        }
        return cb(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
    });
  }

  await app.register(swagger, {
    openapi: { info: { title: `${SMARTQUOTE_BRAND.fullTitle} API`, version: '1.0.0' } },
    transform: jsonSchemaTransform,
  });

  await app.register(cookie, { secret: config.sessionSecret, hook: 'onRequest' });
  await app.register(rateLimit, { global: false, hook: 'preHandler' });
  await registerPerformanceHooks(app);

  app.setErrorHandler((error: unknown, request, reply) => {
    const validationError = isValidationError(error);
    const statusCode = resolveHttpErrorStatus(error, validationError);

    if (statusCode >= 500) {
      request.log.error({ errorCode: getErrorCode(error) }, 'Request failed');
    }

    if (statusCode === 429 || getErrorCode(error) === 'FST_ERR_RATE_LIMIT_EXCEEDED') {
      const retryAfterSeconds = extractRetryAfterSeconds(error);
      if (retryAfterSeconds !== undefined) {
        reply.header('Retry-After', String(retryAfterSeconds));
      }
      return reply
        .status(429)
        .send(
          errorResponse(
            API_ERROR_CODES.RATE_LIMIT_EXCEEDED,
            'Too many requests.',
            request.id,
            retryAfterSeconds !== undefined ? { retryAfterSeconds } : undefined,
          ),
        );
    }

    const fieldErrors = validationError ? extractSafeFieldErrors(error) : undefined;
    const code = resolveHttpErrorCode(statusCode, validationError);
    const message = resolveHttpErrorMessage(statusCode);
    return reply
      .status(statusCode)
      .send(errorResponse(code, message, request.id, fieldErrors ? { fieldErrors } : undefined));
  });

  app.setNotFoundHandler((request, reply) =>
    reply.status(404).send(errorResponse(API_ERROR_CODES.NOT_FOUND, 'Route not found', request.id)),
  );

  app.get('/api/v1/health', { schema: { response: { 200: HealthResponseSchema } } }, async () => ({
    status: 'ok' as const,
  }));

  app.get(
    '/api/v1/ready',
    { schema: { response: { 200: ReadinessResponseSchema, 503: ApiErrorResponseSchema } } },
    async (request, reply) => {
      try {
        await database.ping();
        return { status: 'ready' as const };
      } catch (error) {
        request.log.error({ errorCode: getErrorCode(error) }, 'Database readiness check failed');
        return reply
          .status(503)
          .send(errorResponse('SERVICE_UNAVAILABLE', 'Service is not ready', request.id));
      }
    },
  );

  app.get('/api/v1/openapi.json', async () => app.swagger());

  await app.register(authPlugin, { config, database, email: effectiveEmail });
  await app.register(cataloguePlugin, { config, database });
  await app.register(quotationsPlugin, { config, database });
  await app.register(settingsPlugin, { config, database });
  await app.register(shopsPlugin, { config, database });
  await app.register(masterDataPlugin, { config, database });
  await app.register(mediaPlugin, {
    config,
    database,
    storage: effectiveStorage,
    uploadBaseDir,
    discoveryService,
  });
  await app.register(importExportPlugin, { config, database });
  await app.register(whatsappPlugin, { config, database });

  return app;
}

export {
  requireAdminAuth,
  requireAdminPermission,
  validateCsrfProtection,
  createCsrfProtection,
  SESSION_COOKIE_NAME,
  GUEST_SESSION_COOKIE_NAME,
};
