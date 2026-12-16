import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  SHOP_ID_HEADER,
  SHOP_SLUG_HEADER,
  SlugSchema,
  type ShopWithMembership,
} from '@palnadu/contracts';
import {
  findActivePublicShop,
  listActiveShopMembershipsForUser,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from './auth.guards.js';

declare module 'fastify' {
  interface FastifyRequest {
    shop?: ShopWithMembership;
  }
}

const UuidSchema = z.string().uuid();

export interface ResolvedPublicShop {
  id: string;
  slug: string;
  name: string;
  isDefault: boolean;
}

export function requireShopContext(database: DatabaseClient) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.admin) {
      return reply
        .status(401)
        .send(errorResponse('UNAUTHORIZED', 'Authentication required', request.id));
    }

    const rawHeader = request.headers[SHOP_ID_HEADER];
    if (Array.isArray(rawHeader)) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Duplicate shop header provided', request.id));
    }
    const requestedShopId = typeof rawHeader === 'string' ? rawHeader.trim() : '';

    if (requestedShopId.length > 0 && !UuidSchema.safeParse(requestedShopId).success) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Invalid shop identifier header', request.id));
    }

    // Active membership on an active shop is mandatory for private shop resources (no Super Admin bypass).
    const memberships = await listActiveShopMembershipsForUser(database.db, request.admin.id);

    if (requestedShopId.length > 0) {
      const matched = memberships.find((m) => m.id === requestedShopId);
      if (!matched) {
        return reply
          .status(403)
          .send(
            errorResponse(
              'SHOP_ACCESS_DENIED',
              'Active membership for this shop is required',
              request.id,
            ),
          );
      }
      request.shop = matched;
      return;
    }

    if (memberships.length === 0) {
      return reply
        .status(403)
        .send(
          errorResponse(
            'NO_ACTIVE_SHOP_MEMBERSHIP',
            'No active shop membership found for this account',
            request.id,
          ),
        );
    }

    if (memberships.length > 1) {
      return reply
        .status(400)
        .send(
          errorResponse(
            'SHOP_CONTEXT_REQUIRED',
            `Multiple active shops found; specify target shop via ${SHOP_ID_HEADER}`,
            request.id,
          ),
        );
    }

    request.shop = memberships[0];
  };
}

export async function resolvePublicShopContext(
  database: DatabaseClient,
  request: FastifyRequest,
  reply: FastifyReply,
  explicitSlug?: string | null,
): Promise<ResolvedPublicShop | null> {
  const headerSlug = request.headers[SHOP_SLUG_HEADER];
  if (Array.isArray(headerSlug)) {
    reply
      .status(400)
      .send(errorResponse('VALIDATION_ERROR', 'Duplicate shop slug header', request.id));
    return null;
  }

  const candidateSlug = (explicitSlug ?? (typeof headerSlug === 'string' ? headerSlug : ''))
    .trim()
    .toLowerCase();

  if (candidateSlug.length > 0) {
    if (!SlugSchema.safeParse(candidateSlug).success) {
      reply
        .status(400)
        .send(errorResponse('INVALID_SHOP_SLUG', 'Invalid shop slug parameter', request.id));
      return null;
    }
    const shop = await findActivePublicShop(database.db, candidateSlug);
    if (!shop) {
      reply.status(404).send(errorResponse('SHOP_NOT_FOUND', 'Shop not found', request.id));
      return null;
    }
    return shop;
  }

  const defaultShop = await findActivePublicShop(database.db);
  if (!defaultShop) {
    reply.status(404).send(errorResponse('SHOP_NOT_FOUND', 'Shop not found', request.id));
    return null;
  }
  return defaultShop;
}
