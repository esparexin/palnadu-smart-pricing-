import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  AuthActionMessageResponseSchema,
  ChangePasswordRequestSchema,
  ChangePasswordResponseSchema,
  PIN_POLICY,
  RequestPinResetOtpSchema,
  ResetPinWithOtpSchema,
  SMARTQUOTE_BRAND,
} from '@palnadu/contracts';
import {
  AuthServiceError,
  changeAdminPassword,
  generateSessionToken,
  OwnerAuthError,
  requestPinResetOtp,
  resetPinWithOtp,
  type DatabaseClient,
  type EmailDeliveryPort,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { setAdminSessionCookie } from './auth-cookies.js';
import { errorResponse, requireAdminAuth } from './auth.guards.js';

export interface PinResetRouteOptions {
  config: ServerConfig;
  database: DatabaseClient;
  email: EmailDeliveryPort;
}

export async function dispatchAuthEmail(
  email: EmailDeliveryPort,
  to: string,
  subject: string,
  text: string,
  logError: (err: unknown, msg: string) => void,
): Promise<boolean> {
  try {
    const result = await email.send({ to, subject, text });
    return result.sent;
  } catch (err) {
    logError(err, 'Failed to dispatch transactional auth email');
    return false;
  }
}

export const pinResetRoutes: FastifyPluginAsync<PinResetRouteOptions> = async (
  rawApp: FastifyInstance,
  options: PinResetRouteOptions,
) => {
  const { config, database, email } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();

  app.post(
    '/api/v1/owner/auth/pin-reset/request-otp',
    {
      config: { rateLimit: { max: 5, timeWindow: '15 minutes' } },
      schema: {
        body: RequestPinResetOtpSchema,
        response: {
          200: AuthActionMessageResponseSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const result = await requestPinResetOtp(database.db, request.body.email);
      if (result) {
        await dispatchAuthEmail(
          email,
          result.user.email,
          `Your ${SMARTQUOTE_BRAND.name} PIN reset verification OTP`,
          `Use this 6-digit OTP to reset your PIN (valid for ${PIN_POLICY.OTP_TTL_MINUTES} minutes): ${result.otp}`,
          (err, msg) => request.log.warn(err, msg),
        );
      }
      return AuthActionMessageResponseSchema.parse({
        success: true,
        message: 'If an account exists for that email, a 6-digit verification OTP has been sent.',
      });
    },
  );

  app.post(
    '/api/v1/owner/auth/pin-reset/confirm',
    {
      config: { rateLimit: { max: 10, timeWindow: '15 minutes' } },
      schema: {
        body: ResetPinWithOtpSchema,
        response: {
          200: AuthActionMessageResponseSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        await resetPinWithOtp(database.db, request.body);
        return AuthActionMessageResponseSchema.parse({
          success: true,
          message: 'Your 6-digit PIN has been reset. Please sign in with your new PIN.',
        });
      } catch (err) {
        if (err instanceof OwnerAuthError) {
          return reply.status(400).send(errorResponse(err.code, err.message, request.id));
        }
        throw err;
      }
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
      return ChangePasswordResponseSchema.parse({
        success: true,
        expiresAt: expiresAt.toISOString(),
      });
    },
  );
};
