import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminUserSchema,
  ApiErrorResponseSchema,
  ChangePasswordRequestSchema,
  ChangePasswordResponseSchema,
  LoginRequestSchema,
  LogoutResponseSchema,
  SessionResponseSchema,
  type AdminUser,
} from '@palnadu/contracts';
import {
  AuthServiceError,
  changeAdminPassword,
  cleanExpiredSessions,
  createAdminSession,
  findAdminUserByNormalizedEmail,
  generateSessionToken,
  verifyPassword,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import {
  clearAdminSessionCookie,
  revokeIncomingAdminSession,
  setAdminSessionCookie,
} from './auth-cookies.js';
import {
  SESSION_COOKIE_NAME,
  createCsrfProtection,
  errorResponse,
  requireAdminAuth,
  requireAdminPermission,
  validateCsrfProtection,
} from './auth.guards.js';
import { LoginThrottle } from './login-throttle.js';

export {
  SESSION_COOKIE_NAME,
  createCsrfProtection,
  errorResponse,
  requireAdminAuth,
  requireAdminPermission,
  validateCsrfProtection,
};

const DUMMY_SCRYPT_HASH =
  '$scrypt$N=16384,r=8,p=1$0123456789abcdef0123456789abcdef$0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

export interface AuthPluginOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

export const authPlugin: FastifyPluginAsync<AuthPluginOptions> = async (
  rawApp: FastifyInstance,
  options: AuthPluginOptions,
) => {
  const { config, database } = options;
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
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { email, password } = request.body;
      const retryAfter = throttle.check(email, request.ip);
      if (retryAfter > 0) {
        reply.header('Retry-After', String(retryAfter));
        return reply
          .status(429)
          .send(
            errorResponse(
              'RATE_LIMIT_EXCEEDED',
              'Too many login attempts. Please try again later.',
              request.id,
            ),
          );
      }

      const user = await findAdminUserByNormalizedEmail(database.db, email);
      if (!user) {
        await verifyPassword(password, DUMMY_SCRYPT_HASH);
        await throttle.recordFailure(email, request.ip);
        return reply
          .status(401)
          .send(errorResponse('INVALID_CREDENTIALS', 'Invalid email or password', request.id));
      }

      const isValidPassword = await verifyPassword(password, user.passwordHash);
      if (!isValidPassword) {
        await throttle.recordFailure(email, request.ip);
        return reply
          .status(401)
          .send(errorResponse('INVALID_CREDENTIALS', 'Invalid email or password', request.id));
      }

      if (user.status !== 'active') {
        return reply
          .status(403)
          .send(errorResponse('ACCOUNT_SUSPENDED', 'Account is suspended', request.id));
      }

      throttle.clearAccount(email);
      await revokeIncomingAdminSession(request, database);

      const sessionToken = generateSessionToken();
      const expiresAt = new Date(Date.now() + config.sessionTtlHours * 3600 * 1000);
      await createAdminSession(database.db, { userId: user.id, sessionToken, expiresAt });
      void cleanExpiredSessions(database.db).catch(() => {});
      setAdminSessionCookie(reply, config, sessionToken, expiresAt);

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          status: user.status as AdminUser['status'],
          permissions: user.permissions as AdminUser['permissions'],
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
        },
        expiresAt: expiresAt.toISOString(),
      };
    },
  );

  app.post(
    '/api/v1/admin/auth/change-password',
    {
      config: {
        rateLimit: {
          max: 5,
          timeWindow: '15 minutes',
          keyGenerator: (request) => `pwd:${request.admin?.id ?? request.ip}`,
        },
      },
      preHandler: [requireAdminAuth(database)],
      schema: {
        body: ChangePasswordRequestSchema,
        response: {
          200: ChangePasswordResponseSchema,
          400: ApiErrorResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const nextSessionToken = generateSessionToken();
      const expiresAt = new Date(Date.now() + config.sessionTtlHours * 3600 * 1000);
      try {
        await changeAdminPassword(database.db, {
          userId: request.admin!.id,
          currentPassword: request.body.currentPassword,
          newPassword: request.body.newPassword,
          newSessionToken: nextSessionToken,
          expiresAt,
        });
      } catch (err) {
        if (err instanceof AuthServiceError) {
          const status =
            err.code === 'INVALID_CURRENT_PASSWORD' || err.code === 'UNAUTHORIZED' ? 401 : 400;
          return reply.status(status).send(errorResponse(err.code, err.message, request.id));
        }
        throw err;
      }

      setAdminSessionCookie(reply, config, nextSessionToken, expiresAt);
      return { success: true as const, expiresAt: expiresAt.toISOString() };
    },
  );

  app.post(
    '/api/v1/admin/auth/logout',
    {
      schema: { response: { 200: LogoutResponseSchema } },
    },
    async (request, reply) => {
      await revokeIncomingAdminSession(request, database);
      clearAdminSessionCookie(reply, config);
      return { success: true as const };
    },
  );

  app.get(
    '/api/v1/admin/auth/me',
    {
      preHandler: [requireAdminAuth(database)],
      schema: { response: { 200: AdminUserSchema, 401: ApiErrorResponseSchema } },
    },
    async (request) => request.admin!,
  );
};
