import type { FastifyPluginAsync } from 'fastify';
import type {
  DatabaseClient,
  HybridImageDiscoveryService,
  StoragePort,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { mediaRoutes } from './media.routes.js';
import { mediaFileRoutes } from './media-file.routes.js';
import { discoveryRoutes } from './discovery.routes.js';

export interface MediaPluginOptions {
  config: ServerConfig;
  database: DatabaseClient;
  storage?: StoragePort;
  uploadBaseDir?: string;
  discoveryService?: HybridImageDiscoveryService;
}

export const mediaPlugin: FastifyPluginAsync<MediaPluginOptions> = async (rawApp, options) => {
  const { database, storage, uploadBaseDir = 'uploads', discoveryService } = options;
  await rawApp.register(mediaRoutes, {
    database,
    storage,
    prefix: '/api/v1/admin',
  });
  await rawApp.register(mediaFileRoutes, {
    storage,
    uploadBaseDir,
    prefix: '/api/v1',
  });
  await rawApp.register(discoveryRoutes, {
    database,
    discoveryService,
    prefix: '/api/v1/admin',
  });
};
