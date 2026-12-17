import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  CompanyProfileSchema,
  PERMISSION_GROUPS,
  UpdateCompanyProfileSchema,
} from '@palnadu/contracts';
import { getCompanyProfile, updateCompanyProfile, type DatabaseClient } from '@palnadu/persistence';
import { requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';

export interface CompanySettingsRouteOptions {
  database: DatabaseClient;
}

export const companySettingsRoutes: FastifyPluginAsync<CompanySettingsRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();

  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.COMPANY_SETTINGS_READ),
    requireShopContext(database),
  ];
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.SETTINGS_MANAGE),
    requireShopContext(database),
  ];

  // GET /api/v1/admin/settings/company
  app.get(
    '/company',
    {
      preHandler: adminRead,
      schema: {
        response: {
          200: CompanyProfileSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const profile = await getCompanyProfile(database.db, request.shop!.id);
      return CompanyProfileSchema.parse(profile);
    },
  );

  // PUT /api/v1/admin/settings/company
  app.put(
    '/company',
    {
      preHandler: adminManage,
      schema: {
        body: UpdateCompanyProfileSchema,
        response: {
          200: CompanyProfileSchema,
          400: ApiErrorResponseSchema,
          401: ApiErrorResponseSchema,
          403: ApiErrorResponseSchema,
        },
      },
    },
    async (request) => {
      const updated = await updateCompanyProfile(database.db, request.shop!.id, request.body);
      return CompanyProfileSchema.parse(updated);
    },
  );
};
