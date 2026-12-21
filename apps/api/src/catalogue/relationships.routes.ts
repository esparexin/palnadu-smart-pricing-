import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminRelationshipCreateSchema,
  AdminRelationshipUpdateSchema,
  ApiErrorResponseSchema,
  RelationshipResponseSchema,
} from '@palnadu/contracts';
import {
  createProductRelationship,
  findProductById,
  findProductRelationshipById,
  findRelationshipBySourceTargetType,
  updateProductRelationship,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import {
  ProductIdParamSchema,
  VariantIdParamSchema as RelIdParamSchema,
} from './catalogue.helpers.js';
import { relationshipReadDeleteRoutes, toRelationshipDto } from './relationships-read.routes.js';

export interface CatalogueRouteOptions {
  database: DatabaseClient;
}

export const relationshipsRoutes: FastifyPluginAsync<CatalogueRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminManage } = buildCatalogueGuards(database);

  app.post(
    '/products/:productId/relationships',
    {
      preHandler: adminManage,
      schema: {
        params: ProductIdParamSchema,
        body: AdminRelationshipCreateSchema,
        response: {
          201: RelationshipResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId } = request.params;
      const { targetProductId, relationshipType, confirmedByAdmin, notes } = request.body;

      if (targetProductId === productId) {
        return reply
          .status(400)
          .send(
            errorResponse(
              'SELF_RELATION_NOT_ALLOWED',
              'A product cannot relate to itself',
              request.id,
            ),
          );
      }
      if (!(await findProductById(database.db, shopId, productId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Source product not found', request.id));
      }
      if (!(await findProductById(database.db, shopId, targetProductId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Target product not found', request.id));
      }

      const dup = await findRelationshipBySourceTargetType(
        database.db,
        shopId,
        productId,
        targetProductId,
        relationshipType,
      );
      if (dup) {
        return reply
          .status(409)
          .send(
            errorResponse('DUPLICATE_RELATIONSHIP', 'This relationship already exists', request.id),
          );
      }

      try {
        const created = await createProductRelationship(database.db, shopId, productId, {
          targetProductId,
          relationshipType,
          confirmedByAdmin,
          notes,
        });
        bumpCatalogueRevision(shopId, request.log);
        return reply.status(201).send(RelationshipResponseSchema.parse(toRelationshipDto(created)));
      } catch (err: unknown) {
        if ((err as { code?: string }).code === 'DEPENDENCY_CYCLE') {
          return reply
            .status(409)
            .send(errorResponse('DEPENDENCY_CYCLE', (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.patch(
    '/products/:productId/relationships/:id',
    {
      preHandler: adminManage,
      schema: {
        params: RelIdParamSchema,
        body: AdminRelationshipUpdateSchema,
        response: {
          200: RelationshipResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId, id } = request.params;
      const data = request.body;

      const existing = await findProductRelationshipById(database.db, shopId, productId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('RELATIONSHIP_NOT_FOUND', 'Relationship not found', request.id));

      if (data.relationshipType && data.relationshipType !== existing.relationshipType) {
        const dup = await findRelationshipBySourceTargetType(
          database.db,
          shopId,
          productId,
          existing.targetProductId,
          data.relationshipType,
          id,
        );
        if (dup) {
          return reply
            .status(409)
            .send(
              errorResponse(
                'DUPLICATE_RELATIONSHIP',
                'This relationship already exists',
                request.id,
              ),
            );
        }
      }

      try {
        const updated = await updateProductRelationship(database.db, shopId, productId, id, data);
        bumpCatalogueRevision(shopId, request.log);
        return RelationshipResponseSchema.parse(toRelationshipDto(updated!));
      } catch (err: unknown) {
        if ((err as { code?: string }).code === 'DEPENDENCY_CYCLE') {
          return reply
            .status(409)
            .send(errorResponse('DEPENDENCY_CYCLE', (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  await rawApp.register(relationshipReadDeleteRoutes, { database });
};
