import type { FastifyPluginAsync } from 'fastify';
import type { DatabaseClient } from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { createCsrfProtection } from '../auth/auth.guards.js';
import { shopsRoutes } from './shops.routes.js';

export interface ShopsPluginOptions {
  config: ServerConfig;
  database: DatabaseClient;
}

export const shopsPlugin: FastifyPluginAsync<ShopsPluginOptions> = async (rawApp, options) => {
  rawApp.addHook('onRequest', createCsrfProtection(options.config.allowedOrigins));
  await rawApp.register(shopsRoutes, {
    database: options.database,
    prefix: '/api/v1/admin/shops',
  });
};
