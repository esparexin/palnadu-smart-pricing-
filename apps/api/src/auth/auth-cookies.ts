import type { FastifyReply, FastifyRequest } from 'fastify';
import { revokeSessionByToken, type DatabaseClient } from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { SESSION_COOKIE_NAME } from './auth.guards.js';

export function setAdminSessionCookie(
  reply: FastifyReply,
  config: ServerConfig,
  sessionToken: string,
  expiresAt: Date,
): void {
  reply.setCookie(SESSION_COOKIE_NAME, sessionToken, {
    path: '/',
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    signed: true,
    maxAge: config.sessionTtlHours * 3600,
    expires: expiresAt,
  });
}

export function clearAdminSessionCookie(reply: FastifyReply, config: ServerConfig): void {
  reply.clearCookie(SESSION_COOKIE_NAME, {
    path: '/',
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    signed: true,
  });
}

export async function revokeIncomingAdminSession(
  request: FastifyRequest,
  database: DatabaseClient,
): Promise<void> {
  const rawCookie = request.cookies[SESSION_COOKIE_NAME];
  if (!rawCookie) return;
  const unsigned = request.unsignCookie(rawCookie);
  if (!unsigned.valid || !unsigned.value) return;
  try {
    await revokeSessionByToken(database.db, unsigned.value);
  } catch {
    // Best-effort revocation keeps login/logout resilient
  }
}
