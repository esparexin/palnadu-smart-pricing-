import type { FastifyPluginAsync } from 'fastify';
import type { DatabaseClient } from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { adminQuotationsRoutes } from './admin-quotations.routes.js';
import { guestEmailRoutes } from './guest-email.routes.js';
import { guestQuotationsRoutes } from './guest-quotations.routes.js';
import { quotationsRoutes } from './quotations.routes.js';

export interface QuotationsPluginOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

export const quotationsPlugin: FastifyPluginAsync<QuotationsPluginOptions> = async (
  rawApp,
  options,
) => {
  const { config, database } = options;
  const routeOptions = { config, database };

  await rawApp.register(quotationsRoutes, { ...routeOptions, prefix: '/api/v1/public' });
  await rawApp.register(quotationsRoutes, { ...routeOptions, prefix: '/api/v1/catalogue' });
  await rawApp.register(guestQuotationsRoutes, { ...routeOptions, prefix: '/api/v1/public' });
  await rawApp.register(guestEmailRoutes, { ...routeOptions, prefix: '/api/v1/public' });
  await rawApp.register(adminQuotationsRoutes, { ...routeOptions, prefix: '/api/v1/admin' });
};
