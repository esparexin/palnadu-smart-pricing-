import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  AuthActionMessageResponseSchema,
  ForgotPasswordRequestSchema,
  OwnerRegisterRequestSchema,
  OwnerRegisterResponseSchema,
  ResetPasswordRequestSchema,
  SMARTQUOTE_BRAND,
} from '@palnadu/contracts';
import {
  generateSessionToken,
  OwnerAuthError,
  registerShopOwner,
  requestPasswordResetToken,
  resetPasswordWithToken,
  toAdminUserDto,
  type DatabaseClient,
  type EmailDeliveryPort,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { setAdminSessionCookie } from './auth-cookies.js';
import { errorResponse } from './auth.guards.js';
import { ownerVerificationRoutes } from './owner-verification.routes.js';
import { dispatchAuthEmail, pinResetRoutes } from './pin-reset.routes.js';

export interface OwnerAuthRouteOptions {
  config: ServerConfig;
  database: DatabaseClient;
  email: EmailDeliveryPort;
}

export const ownerAuthRoutes: FastifyPluginAsync<OwnerAuthRouteOptions> = async (
  rawApp: FastifyInstance,
  options: OwnerAuthRouteOptions,
) => {
  const { config, database, email } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const appUrl = config.publicAppUrl;

  app.post(
    '/api/v1/owner/auth/register',
    {
      config: { rateLimit: { max: 5, timeWindow: '15 minutes' } },
      schema: {
        body: OwnerRegisterRequestSchema,
        response: {
          201: OwnerRegisterResponseSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const sessionToken = generateSessionToken();
      const expiresAt = new Date(Date.now() + config.sessionTtlHours * 3600 * 1000);
      try {
        const { user, shop, verificationToken } = await registerShopOwner(
          database.db,
          request.body,
          sessionToken,
          expiresAt,
        );
        setAdminSessionCookie(reply, config, sessionToken, expiresAt);

        const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(verificationToken)}`;
        await dispatchAuthEmail(
          email,
          user.email,
          `Verify your ${SMARTQUOTE_BRAND.fullTitle} account`,
          `Welcome to ${SMARTQUOTE_BRAND.fullTitle}.\n\nVerify your email address using this link (valid for 24 hours):\n${verifyUrl}`,
          (err, msg) => request.log.warn(err, msg),
        );

        return reply.status(201).send(
          OwnerRegisterResponseSchema.parse({
            user: toAdminUserDto(user),
            shop,
            expiresAt: expiresAt.toISOString(),
            verificationRequired: true,
          }),
        );
      } catch (err) {
        if (err instanceof OwnerAuthError) {
          const status = err.statusCode === 409 ? 409 : 400;
          return reply.status(status).send(errorResponse(err.code, err.message, request.id));
        }
        throw err;
      }
    },
  );

  app.post(
    '/api/v1/owner/auth/forgot-password',
    {
      config: { rateLimit: { max: 5, timeWindow: '15 minutes' } },
      schema: {
        body: ForgotPasswordRequestSchema,
        response: {
          200: AuthActionMessageResponseSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const result = await requestPasswordResetToken(database.db, request.body.email);
      if (result) {
        const resetUrl = `${appUrl}/reset-password?token=${encodeURIComponent(result.resetToken)}`;
        await dispatchAuthEmail(
          email,
          result.user.email,
          `Reset your ${SMARTQUOTE_BRAND.name} password`,
          `Use this single-use link (valid for 30 minutes) to reset your password:\n${resetUrl}`,
          (err, msg) => request.log.warn(err, msg),
        );
      }
      return AuthActionMessageResponseSchema.parse({
        success: true,
        message: 'If an account exists for that email, a password reset link has been sent.',
      });
    },
  );

  app.post(
    '/api/v1/owner/auth/reset-password',
    {
      config: { rateLimit: { max: 10, timeWindow: '15 minutes' } },
      schema: {
        body: ResetPasswordRequestSchema,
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
        await resetPasswordWithToken(database.db, request.body.token, request.body.newPassword);
        return AuthActionMessageResponseSchema.parse({
          success: true,
          message: 'Your password has been updated. Please sign in with your new password.',
        });
      } catch (err) {
        if (err instanceof OwnerAuthError) {
          return reply.status(400).send(errorResponse(err.code, err.message, request.id));
        }
        throw err;
      }
    },
  );

  await rawApp.register(pinResetRoutes, options);
  await rawApp.register(ownerVerificationRoutes, options);
};
