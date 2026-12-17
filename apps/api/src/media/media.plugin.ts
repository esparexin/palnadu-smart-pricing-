import type { FastifyPluginAsync } from 'fastify';
import type {
  DatabaseClient,
  HybridImageDiscoveryService,
  StoragePort,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { mediaRoutes } from './media.routes.js';
import { discoveryRoutes } from './discovery.routes.js';

export interface MediaPluginOptions {
  config: ServerConfig;
  database: DatabaseClient;
  storage?: StoragePort;
  discoveryService?: HybridImageDiscoveryService;
}

export const mediaPlugin: FastifyPluginAsync<MediaPluginOptions> = async (rawApp, options) => {
  const { database, storage, discoveryService } = options;
  await rawApp.register(mediaRoutes, {
    database,
    storage,
    prefix: '/api/v1/admin',
  });
  await rawApp.register(discoveryRoutes, {
    database,
    discoveryService,
    prefix: '/api/v1/admin',
  });
};
