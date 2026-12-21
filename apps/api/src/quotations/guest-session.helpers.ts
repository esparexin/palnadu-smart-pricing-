import type { FastifyReply, FastifyRequest } from 'fastify';
import type { CustomerAddress } from '@palnadu/contracts';
import type { ServerConfig } from '@palnadu/server-config';
import {
  createGuestSession,
  DEFAULT_SHOP_SLUG,
  findValidGuestSessionByToken,
  refreshGuestSessionExpiry,
  type DatabaseClient,
  type GuestSessionRecord,
} from '@palnadu/persistence';
import {
  errorResponse,
  createCsrfProtection,
  GUEST_SESSION_COOKIE_NAME,
} from '../auth/auth.guards.js';
import { resolvePublicShopContext, type ResolvedPublicShop } from '../auth/shop-context.guards.js';

export function createGuestCsrfProtection(config: ServerConfig) {
  return createCsrfProtection([...config.allowedOrigins, config.publicAppUrl]);
}

export function setPrivateGuestHeaders(reply: FastifyReply): void {
  reply.header('Cache-Control', 'private, no-store');
  reply.header('Pragma', 'no-cache');
  reply.header('Vary', 'Cookie, x-shop-slug');
  reply.header('Referrer-Policy', 'no-referrer');
  reply.header('X-Robots-Tag', 'noindex, nofollow');
}

export function computeGuestExpiry(config: ServerConfig): Date {
  return new Date(Date.now() + config.guestSessionTtlDays * 86_400 * 1000);
}

export function getGuestSessionCookieName(
  shop: Pick<ResolvedPublicShop, 'slug' | 'isDefault'>,
): string {
  return shop.isDefault || shop.slug === DEFAULT_SHOP_SLUG
    ? GUEST_SESSION_COOKIE_NAME
    : `${GUEST_SESSION_COOKIE_NAME}_${shop.slug}`;
}

export function setGuestSessionCookie(
  reply: FastifyReply,
  shop: Pick<ResolvedPublicShop, 'slug' | 'isDefault'>,
  sessionToken: string,
  config: ServerConfig,
  expiresAt: Date,
): void {
  reply.setCookie(getGuestSessionCookieName(shop), sessionToken, {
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
  shop: ResolvedPublicShop,
): Promise<{ session: GuestSessionRecord; token: string } | null> {
  const rawCookie = request.cookies[getGuestSessionCookieName(shop)];
  if (!rawCookie) return null;

  const unsigned = request.unsignCookie(rawCookie);
  if (!unsigned.valid || !unsigned.value) return null;

  const session = await findValidGuestSessionByToken(database.db, shop.id, unsigned.value);
  if (!session) return null;

  return { session, token: unsigned.value };
}

export async function getOrCreateGuestSession(
  request: FastifyRequest,
  reply: FastifyReply,
  database: DatabaseClient,
  config: ServerConfig,
  shop: ResolvedPublicShop,
  initialProfile?: {
    customerName?: string | null;
    customerEmail?: string | null;
    customerPhone?: string | null;
    customerAddress?: CustomerAddress | null;
  },
): Promise<GuestSessionRecord> {
  const expiresAt = computeGuestExpiry(config);
  const existing = await resolveGuestSession(request, database, shop);
  if (existing) {
    const refreshed = await refreshGuestSessionExpiry(database.db, existing.session.id, expiresAt);
    setGuestSessionCookie(reply, shop, existing.token, config, expiresAt);
    return refreshed ?? existing.session;
  }

  const created = await createGuestSession(database.db, shop.id, {
    expiresAt,
    customerName: initialProfile?.customerName ?? null,
    customerEmail: initialProfile?.customerEmail ?? null,
    customerPhone: initialProfile?.customerPhone ?? null,
    customerAddress: initialProfile?.customerAddress ?? null,
  });
  setGuestSessionCookie(reply, shop, created.sessionToken, config, expiresAt);
  return created.session;
}

export async function requirePublicGuestContext(
  request: FastifyRequest,
  reply: FastifyReply,
  database: DatabaseClient,
  shopSlug?: string | null,
): Promise<{ shop: ResolvedPublicShop; session: GuestSessionRecord; token: string } | null> {
  const shop = await resolvePublicShopContext(database, request, reply, shopSlug);
  if (!shop) return null;
  const resolved = await resolveGuestSession(request, database, shop);
  if (!resolved) {
    reply
      .status(401)
      .send(errorResponse('GUEST_SESSION_REQUIRED', 'Guest session required', request.id));
    return null;
  }
  return { shop, session: resolved.session, token: resolved.token };
}
