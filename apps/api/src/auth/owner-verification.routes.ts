import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminUserSchema,
  ApiErrorResponseSchema,
  AuthActionMessageResponseSchema,
  SMARTQUOTE_BRAND,
  UpdateProfileRequestSchema,
  VerifyEmailRequestSchema,
  VerifyEmailResponseSchema,
} from '@palnadu/contracts';
import {
  issueAuthToken,
  OwnerAuthError,
  toAdminUserDto,
  updateUserDisplayName,
  verifyEmailWithToken,
  type DatabaseClient,
  type EmailDeliveryPort,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { errorResponse, requireAdminAuth } from './auth.guards.js';
import { dispatchAuthEmail } from './pin-reset.routes.js';

export interface OwnerVerificationRouteOptions {
  config: ServerConfig;
  database: DatabaseClient;
  email: EmailDeliveryPort;
}

export const ownerVerificationRoutes: FastifyPluginAsync<OwnerVerificationRouteOptions> = async (
  rawApp: FastifyInstance,
  options: OwnerVerificationRouteOptions,
) => {
  const { config, database, email } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const appUrl = config.publicAppUrl;

  app.post(
    '/api/v1/owner/auth/verify-email',
    {
      config: { rateLimit: { max: 10, timeWindow: '15 minutes' } },
      schema: {
        body: VerifyEmailRequestSchema,
        response: {
          200: VerifyEmailResponseSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const verifiedAt = await verifyEmailWithToken(database.db, request.body.token);
        return VerifyEmailResponseSchema.parse({
          success: true,
          emailVerifiedAt: verifiedAt.toISOString(),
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
    '/api/v1/owner/auth/resend-verification',
    {
      config: { rateLimit: { max: 3, timeWindow: '15 minutes' } },
      preHandler: [requireAdminAuth(database)],
      schema: {
        response: {
          200: AuthActionMessageResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request) => {
      if (request.admin!.emailVerifiedAt) {
        return AuthActionMessageResponseSchema.parse({
          success: true,
          message: 'Your email address is already verified.',
        });
      }
      const { rawToken } = await issueAuthToken(
        database.db,
        request.admin!.id,
        'email_verification',
      );
      const verifyUrl = `${appUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
      const sent = await dispatchAuthEmail(
        email,
        request.admin!.email,
        `Verify your ${SMARTQUOTE_BRAND.fullTitle} account`,
        `Verify your email address using this link (valid for 24 hours):\n${verifyUrl}`,
        (err, msg) => request.log.warn(err, msg),
      );
      return AuthActionMessageResponseSchema.parse({
        success: true,
        message: sent
          ? 'Verification email sent. Please check your inbox.'
          : 'Verification link generated, but email delivery is not configured on this environment.',
      });
    },
  );

  app.patch(
    '/api/v1/admin/auth/profile',
    {
      preHandler: [requireAdminAuth(database)],
      schema: {
        body: UpdateProfileRequestSchema,
        response: {
          200: AdminUserSchema,
          400: ApiErrorResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const updated = await updateUserDisplayName(
          database.db,
          request.admin!.id,
          request.body.name,
        );
        return AdminUserSchema.parse(toAdminUserDto(updated));
      } catch (err) {
        if (err instanceof OwnerAuthError) {
          const status = err.statusCode === 404 ? 404 : 400;
          return reply.status(status).send(errorResponse(err.code, err.message, request.id));
        }
        throw err;
      }
    },
  );
};
