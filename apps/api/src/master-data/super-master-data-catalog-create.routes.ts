import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  CANONICAL_PERMISSIONS,
  MasterAttributeCreateSchema,
  MasterAttributeDtoSchema,
  MasterModelCreateSchema,
  MasterModelDtoSchema,
} from '@palnadu/contracts';
import {
  createMasterAttribute,
  createMasterModel,
  findMasterAttributeConflict,
  findMasterModelBySlug,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { formatMasterAttribute, formatMasterModel } from './master-data.helpers.js';

export const superMasterDataCatalogCreateRoutes: FastifyPluginAsync<{
  database: DatabaseClient;
}> = async (rawApp, { database }) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const superOnly = [
    requireAdminAuth(database),
    requireAdminPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE),
  ];

  app.post(
    '/models',
    {
      preHandler: superOnly,
      schema: {
        body: MasterModelCreateSchema,
        response: {
          201: MasterModelDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (await findMasterModelBySlug(database.db, null, request.body.slug)) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_MODEL', 'Global model already exists', request.id));
      }
      try {
        return reply
          .status(201)
          .send(
            MasterModelDtoSchema.parse(
              formatMasterModel(await createMasterModel(database.db, null, request.body)),
            ),
          );
      } catch (err: unknown) {
        const ec = (err as { code?: string }).code;
        if (ec === 'BRAND_NOT_FOUND' || ec === 'CATEGORY_NOT_FOUND') {
          return reply.status(404).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.post(
    '/attributes',
    {
      preHandler: superOnly,
      schema: {
        body: MasterAttributeCreateSchema,
        response: {
          201: MasterAttributeDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (
        await findMasterAttributeConflict(database.db, null, {
          name: request.body.name,
          slug: request.body.slug,
        })
      ) {
        return reply
          .status(409)
          .send(
            errorResponse('DUPLICATE_ATTRIBUTE', 'Global attribute already exists', request.id),
          );
      }
      try {
        return reply
          .status(201)
          .send(
            MasterAttributeDtoSchema.parse(
              formatMasterAttribute(await createMasterAttribute(database.db, null, request.body)),
            ),
          );
      } catch (err: unknown) {
        if ((err as { code?: string }).code === 'UNIT_NOT_FOUND') {
          return reply
            .status(404)
            .send(errorResponse('UNIT_NOT_FOUND', (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );
};
