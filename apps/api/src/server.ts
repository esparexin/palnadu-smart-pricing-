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
  ApiErrorResponseSchema,
  HealthResponseSchema,
  ReadinessResponseSchema,
  SMARTQUOTE_BRAND,
} from '@palnadu/contracts';
import cookie from '@fastify/cookie';
import rateLimit from '@fastify/rate-limit';
import type { ServerConfig } from '@palnadu/server-config';
import {
  configureWhatsAppCrypto,
  createEmailDeliveryAdapter,
  type DatabaseClient,
  type EmailDeliveryPort,
  type HybridImageDiscoveryService,
  type StoragePort,
} from '@palnadu/persistence';
import {
  authPlugin,
  requireAdminAuth,
  requireAdminPermission,
  validateCsrfProtection,
  SESSION_COOKIE_NAME,
} from './auth/auth.plugin.js';
import { GUEST_SESSION_COOKIE_NAME } from './auth/auth.guards.js';
import { cataloguePlugin } from './catalogue/catalogue.plugin.js';
import { configureCatalogueRevalidation } from './catalogue/catalogue-revision.js';
import { quotationsPlugin } from './quotations/quotations.plugin.js';
import { settingsPlugin } from './settings/settings.plugin.js';
import { shopsPlugin } from './shops/shops.plugin.js';
import { masterDataPlugin } from './master-data/master-data.plugin.js';
import { mediaPlugin } from './media/media.plugin.js';
import { importExportPlugin } from './import-export/import-export.plugin.js';
import { whatsappPlugin } from './whatsapp/whatsapp.plugin.js';
import { registerPerformanceHooks } from './performance.js';
import {
  getErrorCode,
  getRequestId,
  LOGGER_REDACT_PATHS,
  serverErrorResponse as errorResponse,
} from './server-helpers.js';
import {
  buildCorsOriginChecker,
  registerServerErrorHandlers,
  resolveServerStorage,
} from './server-setup.js';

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
  const effectiveStorage = resolveServerStorage(config, uploadBaseDir, storage);
  const effectiveEmail = email ?? createEmailDeliveryAdapter(config.email);
  configureCatalogueRevalidation({
    url: config.storefrontRevalidateUrl,
    secret: config.revalidateSecret,
  });
  configureWhatsAppCrypto({
    key:
      config.encryptionKey ?? (config.nodeEnv === 'production' ? config.sessionSecret : undefined),
    nodeEnv: config.nodeEnv,
  });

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
    await app.register(cors, {
      origin: buildCorsOriginChecker(config.allowedOrigins),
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
  registerServerErrorHandlers(app);

  app.get('/api/v1/health', { schema: { response: { 200: HealthResponseSchema } } }, async () =>
    HealthResponseSchema.parse({ status: 'ok' }),
  );

  app.get(
    '/api/v1/ready',
    { schema: { response: { 200: ReadinessResponseSchema, 503: ApiErrorResponseSchema } } },
    async (request, reply) => {
      try {
        await database.ping();
        if (typeof database.verifySchemaCompatibility === 'function') {
          const compatibility = await database.verifySchemaCompatibility();
          if (!compatibility.compatible) {
            request.log.error(
              {
                status: compatibility.status,
                appliedCount: compatibility.appliedCount,
                expectedCount: compatibility.expectedCount,
                pendingCount: compatibility.pendingTags.length,
                hashMismatchCount: compatibility.hashMismatches.length,
                orderViolationCount: compatibility.orderViolations.length,
                missingTableCount: compatibility.missingTables.length,
                missingColumnCount: compatibility.missingColumns.length,
                incompatibleChangeCount: compatibility.incompatibleSchemaChanges.length,
              },
              'Database schema compatibility check failed',
            );
            return reply
              .status(503)
              .send(
                ApiErrorResponseSchema.parse(
                  errorResponse('SERVICE_UNAVAILABLE', 'Service is not ready', request.id),
                ),
              );
          }
        } else if (config.nodeEnv !== 'test') {
          request.log.error('Database schema verifier unavailable outside test mode');
          return reply
            .status(503)
            .send(
              ApiErrorResponseSchema.parse(
                errorResponse('SERVICE_UNAVAILABLE', 'Service is not ready', request.id),
              ),
            );
        }
        return ReadinessResponseSchema.parse({ status: 'ready' });
      } catch (error) {
        request.log.error({ errorCode: getErrorCode(error) }, 'Database readiness check failed');
        return reply
          .status(503)
          .send(
            ApiErrorResponseSchema.parse(
              errorResponse('SERVICE_UNAVAILABLE', 'Service is not ready', request.id),
            ),
          );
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
  SESSION_COOKIE_NAME,
  GUEST_SESSION_COOKIE_NAME,
};
