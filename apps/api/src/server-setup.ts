import type { FastifyInstance } from 'fastify';
import { API_ERROR_CODES } from '@palnadu/contracts';
import { createStorageAdapter, type StoragePort } from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import {
  extractRetryAfterSeconds,
  extractSafeFieldErrors,
  getErrorCode,
  isValidationError,
  resolveHttpErrorCode,
  resolveHttpErrorMessage,
  resolveHttpErrorStatus,
  serverErrorResponse as errorResponse,
} from './server-helpers.js';

export function resolveServerStorage(
  config: ServerConfig,
  uploadBaseDir: string,
  storage?: StoragePort,
): StoragePort {
  if (storage) return storage;
  const driver =
    config.storageDriver === 'memory' && config.nodeEnv === 'development'
      ? 'disk'
      : config.storageDriver;
  const mediaOrigin =
    config.nodeEnv === 'development' && !config.hasExplicitPublicAppUrl
      ? `http://127.0.0.1:${config.port}`
      : config.publicAppUrl;
  return createStorageAdapter({
    type: driver,
    baseDir: uploadBaseDir,
    baseUrl: `${mediaOrigin}/api/v1/media/files`,
    cloudinary: config.cloudinary,
  });
}

export function buildCorsOriginChecker(allowedOrigins: readonly string[]) {
  const originSet = new Set(allowedOrigins.map((o) => o.replace(/:(80|443)$/, '').toLowerCase()));
  return (origin: string | undefined, cb: (err: Error | null, allow: boolean) => void) => {
    if (!origin) return cb(null, true);
    try {
      const normalized = new URL(origin).origin.replace(/:(80|443)$/, '').toLowerCase();
      if (originSet.has(normalized)) return cb(null, true);
    } catch {
      /* reject malformed origin */
    }
    return cb(null, false);
  };
}

export function registerServerErrorHandlers(app: FastifyInstance): void {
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
}
