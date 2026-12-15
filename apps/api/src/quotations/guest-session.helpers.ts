import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ServerConfig } from '@palnadu/server-config';
import {
  createGuestSession,
  findValidGuestSessionByToken,
  refreshGuestSessionExpiry,
  type DatabaseClient,
  type GuestSessionRecord,
} from '@palnadu/persistence';
import { createCsrfProtection, GUEST_SESSION_COOKIE_NAME } from '../auth/auth.guards.js';

export function createGuestCsrfProtection(config: ServerConfig) {
  return createCsrfProtection([...config.allowedOrigins, config.publicAppUrl]);
}

export function setPrivateGuestHeaders(reply: FastifyReply): void {
  reply.header('Cache-Control', 'private, no-store');
  reply.header('Pragma', 'no-cache');
  reply.header('Referrer-Policy', 'no-referrer');
  reply.header('X-Robots-Tag', 'noindex, nofollow');
}

export function computeGuestExpiry(config: ServerConfig): Date {
  return new Date(Date.now() + config.guestSessionTtlDays * 86_400 * 1000);
}

export function setGuestSessionCookie(
  reply: FastifyReply,
  sessionToken: string,
  config: ServerConfig,
  expiresAt: Date,
): void {
  reply.setCookie(GUEST_SESSION_COOKIE_NAME, sessionToken, {
    path: '/',
    httpOnly: true,
    secure: config.nodeEnv === 'production',
    sameSite: 'lax',
    signed: true,
    maxAge: config.guestSessionTtlDays * 86_400,
    expires: expiresAt,
  });
}

export async function resolveGuestSession(
  request: FastifyRequest,
  database: DatabaseClient,
): Promise<{ session: GuestSessionRecord; token: string } | null> {
  const rawCookie = request.cookies[GUEST_SESSION_COOKIE_NAME];
  if (!rawCookie) return null;

  const unsigned = request.unsignCookie(rawCookie);
  if (!unsigned.valid || !unsigned.value) return null;

  const session = await findValidGuestSessionByToken(database.db, unsigned.value);
  if (!session) return null;

  return { session, token: unsigned.value };
}

export async function getOrCreateGuestSession(
  request: FastifyRequest,
  reply: FastifyReply,
  database: DatabaseClient,
  config: ServerConfig,
  initialProfile?: {
    customerName?: string | null;
    customerEmail?: string | null;
    customerPhone?: string | null;
  },
): Promise<GuestSessionRecord> {
  const expiresAt = computeGuestExpiry(config);
  const existing = await resolveGuestSession(request, database);
  if (existing) {
    const refreshed = await refreshGuestSessionExpiry(database.db, existing.session.id, expiresAt);
    setGuestSessionCookie(reply, existing.token, config, expiresAt);
    return refreshed ?? existing.session;
  }

  const created = await createGuestSession(database.db, {
    expiresAt,
    customerName: initialProfile?.customerName ?? null,
    customerEmail: initialProfile?.customerEmail ?? null,
    customerPhone: initialProfile?.customerPhone ?? null,
  });
  setGuestSessionCookie(reply, created.sessionToken, config, expiresAt);
  return created.session;
}
