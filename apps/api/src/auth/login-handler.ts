import type { FastifyReply, FastifyRequest } from 'fastify';
import { PIN_POLICY, SessionResponseSchema, type LoginRequest } from '@palnadu/contracts';
import {
  cleanExpiredSessions,
  createAdminSession,
  findAdminUserByNormalizedEmail,
  generateSessionToken,
  getUserLockoutState,
  recordFailedLoginAttempt,
  resetLoginLockout,
  resolveAccountType,
  toAdminUserDto,
  verifyPassword,
  type DatabaseClient,
} from '@palnadu/persistence';
import type { ServerConfig } from '@palnadu/server-config';
import { revokeIncomingAdminSession, setAdminSessionCookie } from './auth-cookies.js';
import { errorResponse } from './auth.guards.js';
import type { LoginThrottle } from './login-throttle.js';

const DUMMY_SCRYPT_HASH =
  '$scrypt$N=16384,r=8,p=1$0123456789abcdef0123456789abcdef$0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

export async function handleLoginRequest(
  request: FastifyRequest<{ Body: LoginRequest }>,
  reply: FastifyReply,
  deps: { config: ServerConfig; database: DatabaseClient; throttle: LoginThrottle },
) {
  const { config, database, throttle } = deps;
  const { email: loginEmail, password, pin, portal } = request.body;
  const credential = pin ?? password!;

  const retryAfter = throttle.check(loginEmail, request.ip);
  if (retryAfter > 0) {
    reply.header('Retry-After', String(retryAfter));
    return reply
      .status(429)
      .send(
        errorResponse(
          'RATE_LIMIT_EXCEEDED',
          'Too many login attempts. Please try again later.',
          request.id,
        ),
      );
  }

  const defaultInvalidMsg =
    pin !== undefined ? 'Invalid email or PIN' : 'Invalid email or password';
  const user = await findAdminUserByNormalizedEmail(database.db, loginEmail);
  if (!user) {
    await verifyPassword(credential, DUMMY_SCRYPT_HASH);
    await throttle.recordFailure(loginEmail, request.ip);
    return reply
      .status(401)
      .send(errorResponse('INVALID_CREDENTIALS', defaultInvalidMsg, request.id));
  }

  const lockState = getUserLockoutState(user);
  if (lockState.locked) {
    reply.header('Retry-After', String(lockState.retryAfterSeconds));
    return reply
      .status(423)
      .send(
        errorResponse(
          'ACCOUNT_LOCKED',
          'Too many failed attempts. Login is temporarily locked. Please use Reset PIN with OTP verification.',
          request.id,
        ),
      );
  }

  const isValidCredential = await verifyPassword(credential, user.passwordHash);
  if (!isValidCredential) {
    const attempt = await recordFailedLoginAttempt(database.db, user.id);
    await throttle.recordFailure(loginEmail, request.ip);
    if (attempt.locked) {
      reply.header('Retry-After', String(attempt.retryAfterSeconds));
      return reply
        .status(423)
        .send(
          errorResponse(
            'ACCOUNT_LOCKED',
            'Maximum 3 failed attempts reached. Login is temporarily locked. Please use Reset PIN with OTP verification.',
            request.id,
          ),
        );
    }
    const remaining = Math.max(0, PIN_POLICY.MAX_FAILED_ATTEMPTS - attempt.failedAttempts);
    const failureMessage =
      pin !== undefined
        ? `Invalid credentials. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining before temporary lockout.`
        : defaultInvalidMsg;
    return reply.status(401).send(errorResponse('INVALID_CREDENTIALS', failureMessage, request.id));
  }

  if (user.status !== 'active') {
    return reply
      .status(403)
      .send(errorResponse('ACCOUNT_SUSPENDED', 'Account is suspended', request.id));
  }

  const accountType = resolveAccountType(user.accountType, user.permissions);
  if (portal === 'platform_admin' && accountType !== 'platform_admin') {
    return reply
      .status(403)
      .send(
        errorResponse(
          'PORTAL_MISMATCH',
          'Shop owners must sign in through the Shop Owner portal.',
          request.id,
        ),
      );
  }
  if (portal === 'owner' && accountType !== 'shop_owner') {
    return reply
      .status(403)
      .send(
        errorResponse(
          'PORTAL_MISMATCH',
          'Platform administrators must sign in through the Platform Admin portal.',
          request.id,
        ),
      );
  }

  throttle.clearAccount(loginEmail);
  await resetLoginLockout(database.db, user.id);
  await revokeIncomingAdminSession(request, database);

  const sessionToken = generateSessionToken();
  const expiresAt = new Date(Date.now() + config.sessionTtlHours * 3600 * 1000);
  await createAdminSession(database.db, { userId: user.id, sessionToken, expiresAt });
  void cleanExpiredSessions(database.db).catch(() => {});
  setAdminSessionCookie(reply, config, sessionToken, expiresAt);

  return SessionResponseSchema.parse({
    user: toAdminUserDto(user),
    expiresAt: expiresAt.toISOString(),
  });
}
