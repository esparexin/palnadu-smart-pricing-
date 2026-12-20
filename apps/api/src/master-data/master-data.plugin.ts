import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { DatabaseClient } from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { createCsrfProtection } from '../auth/auth.guards.js';
import { masterUnitsRoutes } from './master-units.routes.js';
import { masterModelsRoutes } from './master-models.routes.js';
import { masterAttributesRoutes } from './master-attributes.routes.js';
import { categoryAttributesRoutes } from './category-attributes.routes.js';
import { formTemplatesRoutes } from './form-templates.routes.js';
import { formTemplateActionsRoutes } from './form-template-actions.routes.js';
import { superMasterDataRoutes } from './super-master-data.routes.js';
import { superMasterDataCreateRoutes } from './super-master-data-create.routes.js';

export interface MasterDataPluginOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

export const masterDataPlugin: FastifyPluginAsync<MasterDataPluginOptions> = async (
  rawApp: FastifyInstance,
  options: MasterDataPluginOptions,
) => {
  const { config, database } = options;
  rawApp.addHook('onRequest', createCsrfProtection(config.allowedOrigins));

  await rawApp.register(masterUnitsRoutes, { database, prefix: '/api/v1/admin/master-data' });
  await rawApp.register(masterModelsRoutes, { database, prefix: '/api/v1/admin/master-data' });
  await rawApp.register(masterAttributesRoutes, { database, prefix: '/api/v1/admin/master-data' });
  await rawApp.register(categoryAttributesRoutes, {
    database,
    prefix: '/api/v1/admin/master-data',
  });
  await rawApp.register(formTemplatesRoutes, {
    database,
    prefix: '/api/v1/admin/master-data',
  });
  await rawApp.register(formTemplateActionsRoutes, {
    database,
    prefix: '/api/v1/admin/master-data',
  });
  await rawApp.register(superMasterDataRoutes, {
    database,
    prefix: '/api/v1/admin/super-master-data',
  });
  await rawApp.register(superMasterDataCreateRoutes, {
    database,
    prefix: '/api/v1/admin/super-master-data',
  });
};
