import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  GuestEmailActionResponseSchema,
  GuestEmailVerificationRequestSchema,
  GuestRecoveryRequestSchema,
  GuestTokenConsumeResponseSchema,
  GuestTokenConsumeSchema,
} from '@palnadu/contracts';
import {
  consumeGuestEmailToken,
  refreshGuestSessionExpiry,
  requestGuestAccessRecovery,
  requestGuestEmailVerification,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { errorResponse } from '../auth/auth.guards.js';
import {
  computeGuestExpiry,
  createGuestCsrfProtection,
  resolveGuestSession,
  setGuestSessionCookie,
  setPrivateGuestHeaders,
} from './guest-session.helpers.js';

export interface GuestEmailRouteOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

export const guestEmailRoutes: FastifyPluginAsync<GuestEmailRouteOptions> = async (
  rawApp,
  options,
) => {
  const { config, database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const csrfCheck = createGuestCsrfProtection(config);

  app.post(
    '/guest/email/verify-request',
    {
      preHandler: csrfCheck,
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
      schema: {
        body: GuestEmailVerificationRequestSchema,
        response: {
          200: GuestEmailActionResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      const resolved = await resolveGuestSession(request, database);
      if (!resolved) {
        return reply
          .status(401)
          .send(errorResponse('GUEST_SESSION_REQUIRED', 'Guest session required', request.id));
      }
      return requestGuestEmailVerification(database.db, resolved.session, {
        emailConfig: config.email,
        publicAppUrl: config.publicAppUrl,
        quotationId: request.body.quotationId,
      });
    },
  );

  app.post(
    '/guest/recovery/request',
    {
      preHandler: csrfCheck,
      config: { rateLimit: { max: 5, timeWindow: '1 minute' } },
      schema: {
        body: GuestRecoveryRequestSchema,
        response: {
          200: GuestEmailActionResponseSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      return requestGuestAccessRecovery(database.db, request.body.email, {
        emailConfig: config.email,
        publicAppUrl: config.publicAppUrl,
      });
    },
  );

  app.post(
    '/guest/access/consume',
    {
      preHandler: csrfCheck,
      config: { rateLimit: { max: 10, timeWindow: '1 minute' } },
      schema: {
        body: GuestTokenConsumeSchema,
        response: {
          200: GuestTokenConsumeResponseSchema,
          400: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          429: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      setPrivateGuestHeaders(reply);
      const existing = await resolveGuestSession(request, database);
      const consumed = await consumeGuestEmailToken(database.db, request.body.token, {
        currentSession: existing?.session ?? null,
        guestSessionTtlDays: config.guestSessionTtlDays,
      });

      if (!consumed) {
        return reply
          .status(400)
          .send(
            errorResponse(
              'INVALID_OR_EXPIRED_TOKEN',
              'Verification or access link is invalid or expired',
              request.id,
            ),
          );
      }

      if (consumed.newSessionToken) {
        setGuestSessionCookie(
          reply,
          consumed.newSessionToken,
          config,
          new Date(consumed.result.profile.expiresAt),
        );
      } else if (existing) {
        const expiry = computeGuestExpiry(config);
        await refreshGuestSessionExpiry(database.db, existing.session.id, expiry);
        setGuestSessionCookie(reply, existing.token, config, expiry);
      }

      return consumed.result;
    },
  );
};
