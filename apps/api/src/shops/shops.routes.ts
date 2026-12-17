import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  AdminShopCreateSchema,
  AdminShopUpdateSchema,
  ApiErrorResponseSchema,
  CANONICAL_PERMISSIONS,
  hasAnyPermission,
  PERMISSION_GROUPS,
  ShopListResponseSchema,
  ShopWithMembershipSchema,
} from '@palnadu/contracts';
import {
  createShopWithOwnerMembership,
  findShopForUser,
  listShopsForUser,
  ShopServiceError,
  updateShopProfileForUser,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';

export interface ShopsRouteOptions {
  database: DatabaseClient;
}

const ShopIdParamSchema = z.object({ id: z.string().uuid() }).strict();

export const shopsRoutes: FastifyPluginAsync<ShopsRouteOptions> = async (rawApp, options) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();

  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.SHOP_READ),
  ];
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.SHOP_MANAGE),
  ];

  const isSuperAdmin = (perms: readonly string[] | undefined) =>
    hasAnyPermission(perms, [CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE]);

  app.get(
    '/',
    {
      preHandler: adminRead,
      schema: {
        response: {
          200: ShopListResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const items = await listShopsForUser(
        database.db,
        request.admin!.id,
        isSuperAdmin(request.admin?.permissions),
      );
      return ShopListResponseSchema.parse({ items });
    },
  );

  app.get(
    '/:id',
    {
      preHandler: adminRead,
      schema: {
        params: ShopIdParamSchema,
        response: {
          200: ShopWithMembershipSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shop = await findShopForUser(
        database.db,
        request.params.id,
        request.admin!.id,
        isSuperAdmin(request.admin?.permissions),
      );
      if (!shop) {
        return reply.status(404).send(errorResponse('NOT_FOUND', 'Shop not found', request.id));
      }
      return ShopWithMembershipSchema.parse(shop);
    },
  );

  app.post(
    '/',
    {
      preHandler: adminManage,
      schema: {
        body: AdminShopCreateSchema,
        response: {
          200: ShopWithMembershipSchema,
          201: ShopWithMembershipSchema,
          400: ApiErrorResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        const result = await createShopWithOwnerMembership(
          database.db,
          request.admin!.id,
          request.body,
        );
        return reply
          .status(result.isReplay ? 200 : 201)
          .send(ShopWithMembershipSchema.parse(result.shop));
      } catch (err) {
        if (err instanceof ShopServiceError) {
          return reply
            .status(err.statusCode)
            .send(errorResponse(err.code, err.message, request.id));
        }
        throw err;
      }
    },
  );

  app.patch(
    '/:id',
    {
      preHandler: adminManage,
      schema: {
        params: ShopIdParamSchema,
        body: AdminShopUpdateSchema,
        response: {
          200: ShopWithMembershipSchema,
          400: ApiErrorResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      try {
        return ShopWithMembershipSchema.parse(
          await updateShopProfileForUser(
            database.db,
            request.params.id,
            request.admin!.id,
            request.body,
            isSuperAdmin(request.admin?.permissions),
          ),
        );
      } catch (err) {
        if (err instanceof ShopServiceError) {
          return reply
            .status(err.statusCode)
            .send(errorResponse(err.code, err.message, request.id));
        }
        throw err;
      }
    },
  );
};
