import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  CANONICAL_PERMISSIONS,
  CategoryAttributeAssignSchema,
  CategoryAttributeListResponseSchema,
} from '@palnadu/contracts';
import { replaceCategoryAttributes, type DatabaseClient } from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { IdParamSchema } from '../catalogue/catalogue.helpers.js';
import { formatMasterAttribute } from './master-data.helpers.js';

export const superMasterDataCategoryAttributesRoutes: FastifyPluginAsync<{
  database: DatabaseClient;
}> = async (rawApp, { database }) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const superOnly = [
    requireAdminAuth(database),
    requireAdminPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE),
  ];

  app.put(
    '/categories/:id/attributes',
    {
      preHandler: superOnly,
      schema: {
        params: IdParamSchema,
        body: CategoryAttributeAssignSchema,
        response: { 200: CategoryAttributeListResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      try {
        const rows = await replaceCategoryAttributes(
          database.db,
          null,
          request.params.id,
          request.body.items,
        );
        return CategoryAttributeListResponseSchema.parse({
          items: (rows ?? []).map((r) => ({
            attributeId: r.attribute.id,
            isRequired: r.isRequired,
            sortOrder: r.sortOrder,
            attribute: formatMasterAttribute(r.attribute),
          })),
        });
      } catch (err: unknown) {
        const ec = (err as { code?: string }).code;
        if (ec === 'CATEGORY_NOT_FOUND' || ec === 'ATTRIBUTE_NOT_FOUND') {
          return reply.status(404).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );
};
