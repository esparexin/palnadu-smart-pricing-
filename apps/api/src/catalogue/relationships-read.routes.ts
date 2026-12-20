import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ApiErrorResponseSchema,
  RelationshipResponseSchema,
  SuccessResponseSchema,
  type RelationshipResponse,
} from '@palnadu/contracts';
import {
  deleteProductRelationship,
  findProductById,
  findProductRelationshipById,
  listProductRelationships,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import {
  ProductIdParamSchema,
  VariantIdParamSchema as RelIdParamSchema,
} from './catalogue.helpers.js';

export function toRelationshipDto(
  r: NonNullable<Awaited<ReturnType<typeof findProductRelationshipById>>>,
): RelationshipResponse {
  return RelationshipResponseSchema.parse({
    id: r.id,
    sourceProductId: r.sourceProductId,
    targetProductId: r.targetProductId,
    relationshipType: r.relationshipType,
    confirmedByAdmin: r.confirmedByAdmin,
    notes: r.notes,
    createdAt: r.createdAt.toISOString(),
  });
}

export const relationshipReadDeleteRoutes: FastifyPluginAsync<{
  database: DatabaseClient;
}> = async (rawApp, { database }) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminRead, adminManage } = buildCatalogueGuards(database);

  app.get(
    '/products/:productId/relationships',
    {
      preHandler: adminRead,
      schema: {
        params: ProductIdParamSchema,
        response: { 200: z.array(RelationshipResponseSchema), 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId } = request.params;
      if (!(await findProductById(database.db, shopId, productId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }
      const items = await listProductRelationships(database.db, shopId, productId);
      return items.map(toRelationshipDto);
    },
  );

  app.delete(
    '/products/:productId/relationships/:id',
    {
      preHandler: adminManage,
      schema: {
        params: RelIdParamSchema,
        response: { 200: SuccessResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId, id } = request.params;
      const existing = await findProductRelationshipById(database.db, shopId, productId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('RELATIONSHIP_NOT_FOUND', 'Relationship not found', request.id));

      await deleteProductRelationship(database.db, shopId, productId, id);
      bumpCatalogueRevision(shopId, request.log);
      return { success: true as const };
    },
  );
};
