import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminUserSchema,
  ApiErrorResponseSchema,
  LoginRequestSchema,
  LogoutResponseSchema,
  SessionResponseSchema,
} from '@palnadu/contracts';
import type { DatabaseClient, EmailDeliveryPort } from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { clearAdminSessionCookie, revokeIncomingAdminSession } from './auth-cookies.js';
import {
  SESSION_COOKIE_NAME,
  createCsrfProtection,
  errorResponse,
  requireAdminAuth,
  requireAdminPermission,
  validateCsrfProtection,
} from './auth.guards.js';
import { handleLoginRequest } from './login-handler.js';
import { LoginThrottle } from './login-throttle.js';
import { ownerAuthRoutes } from './owner-auth.routes.js';

export {
  SESSION_COOKIE_NAME,
  createCsrfProtection,
  errorResponse,
  requireAdminAuth,
  requireAdminPermission,
  validateCsrfProtection,
};

export interface AuthPluginOptions {
  config: ServerConfig;
  database: DatabaseClient;
  email: EmailDeliveryPort;
}

export const authPlugin: FastifyPluginAsync<AuthPluginOptions> = async (
  rawApp: FastifyInstance,
  options: AuthPluginOptions,
) => {
  const { config, database, email } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const throttle = new LoginThrottle({
    maxFailedAttempts: config.authMaxFailedAttempts,
    lockoutSeconds: config.authLockoutSeconds,
    progressiveDelayMs: config.authProgressiveDelayMs,
    maxIpAttemptsPerMinute: config.authIpRateLimitMax,
  });

  app.addHook('onRequest', createCsrfProtection(config.allowedOrigins));
  app.addHook('onSend', async (_request, reply, payload) => {
    reply.header('Cache-Control', 'no-store');
    reply.header('Pragma', 'no-cache');
    return payload;
  });

  app.post(
    '/api/v1/admin/auth/login',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '1 minute',
          keyGenerator: (request) => {
            const body = request.body as { email?: unknown } | undefined;
            if (body && typeof body.email === 'string') {
              const normalized = body.email.trim().toLowerCase();
              if (normalized.length > 0) return `login:account:${normalized}`;
            }
            return `login:ip:${request.ip}`;
          },
        },
      },
      schema: {
        body: LoginRequestSchema,
        response: {
          200: SessionResponseSchema,
          400: ApiErrorResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          423: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    (request, reply) => handleLoginRequest(request, reply, { config, database, throttle }),
  );

  app.post(
    '/api/v1/admin/auth/logout',
    { schema: { response: { 200: LogoutResponseSchema } } },
    async (request, reply) => {
      await revokeIncomingAdminSession(request, database);
      clearAdminSessionCookie(reply, config);
      return LogoutResponseSchema.parse({ success: true });
    },
  );

  app.get(
    '/api/v1/admin/auth/me',
    {
      preHandler: [requireAdminAuth(database)],
      schema: { response: { 200: AdminUserSchema, 401: ApiErrorResponseSchema } },
    },
    async (request) => AdminUserSchema.parse(request.admin!),
  );

  await rawApp.register(ownerAuthRoutes, { config, database, email });
};
