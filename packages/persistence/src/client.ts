import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import type { ServerConfig } from '@palnadu/server-config';
import { resolveDbSslOption } from './db-url.js';
import { inspectDatabaseCompatibility } from './migration-inspect.js';
import type { DatabaseMigrationReport } from './migration-state.js';
import * as schema from './schema.js';

export interface DatabaseClient {
  db: PostgresJsDatabase<typeof schema> & { $client: postgres.Sql };
  ping(): Promise<void>;
  verifySchemaCompatibility?: () => Promise<DatabaseMigrationReport>;
  close(): Promise<void>;
}

export function createDatabase(config: ServerConfig): DatabaseClient & {
  verifySchemaCompatibility(): Promise<DatabaseMigrationReport>;
} {
  const client = postgres(config.databaseUrl, {
    connect_timeout: 10,
    idle_timeout: 60,
    max: config.databasePoolMax,
    ssl: resolveDbSslOption(config.databaseUrl, config),
  });
  const db = drizzle(client, { schema });

  return {
    db,
    async ping(): Promise<void> {
      await client`select 1`;
    },
    verifySchemaCompatibility(): Promise<DatabaseMigrationReport> {
      return inspectDatabaseCompatibility(client);
    },
    close(): Promise<void> {
      return client.end({ timeout: 5 });
    },
  };
}

export type DbExecutor =
  DatabaseClient['db'] | Parameters<Parameters<DatabaseClient['db']['transaction']>[0]>[0];
