import type { ServerConfig } from '@palnadu/server-config';

/** Returns true when a PostgreSQL connection URL targets a pooler / PgBouncer endpoint. */
export function isPooledDatabaseUrl(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl);
    const host = url.hostname.toLowerCase();
    return (
      host.includes('pooled') ||
      host.includes('pooler') ||
      url.searchParams.get('pgbouncer') === 'true'
    );
  } catch {
    return false;
  }
}

/** Formats host, port, and database name without leaking credentials or query secrets. */
export function formatDbTargetSummary(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    const port = url.port || '5432';
    const db = url.pathname.replace(/^\//, '') || 'postgres';
    return `${url.hostname}:${port}/${db}`;
  } catch {
    return 'invalid-database-url';
  }
}

/** Resolves postgres.js SSL behavior consistently across runtime, readiness, and migrations. */
export function resolveDbSslOption(
  targetUrl: string,
  config: Pick<ServerConfig, 'dbSsl' | 'nodeEnv'>,
): 'require' | boolean | undefined {
  if (config.dbSsl === 'require' || config.nodeEnv === 'production') return 'require';
  if (config.dbSsl === 'disable') return false;
  if (targetUrl.includes('sslmode=require') || targetUrl.includes('prisma.io')) {
    return 'require';
  }
  return undefined;
}
