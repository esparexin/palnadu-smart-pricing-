import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const adminUsers = pgTable(
  'admin_users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    status: text('status').default('active').notNull(),
    accountType: text('account_type').default('shop_owner').notNull(),
    emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
    failedLoginAttempts: integer('failed_login_attempts').default(0).notNull(),
    lockedUntil: timestamp('locked_until', { withTimezone: true }),
    permissions: jsonb('permissions').$type<string[]>().default([]).notNull(),
    ...timestamps,
  },
  (table) => [
    check('admin_users_status_ck', sql`${table.status} in ('active', 'suspended')`),
    check('admin_users_failed_attempts_ck', sql`${table.failedLoginAttempts} >= 0`),
    check(
      'admin_users_account_type_ck',
      sql`${table.accountType} in ('shop_owner', 'platform_admin')`,
    ),
    check('admin_users_email_nonblank_ck', sql`length(btrim(${table.email})) > 0`),
    check('admin_users_name_nonblank_ck', sql`length(btrim(${table.name})) > 0`),
    check('admin_users_password_hash_nonblank_ck', sql`length(btrim(${table.passwordHash})) > 0`),
    check('admin_users_permissions_array_ck', sql`jsonb_typeof(${table.permissions}) = 'array'`),
    uniqueIndex('admin_users_normalized_email_uq').on(sql`lower(btrim(${table.email}))`),
    index('admin_users_status_idx').on(table.status),
    index('admin_users_account_type_idx').on(table.accountType),
  ],
);

export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    sessionTokenHash: text('session_token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'admin_sessions_token_hash_nonblank_ck',
      sql`length(btrim(${table.sessionTokenHash})) > 0`,
    ),
    uniqueIndex('admin_sessions_token_hash_uq').on(table.sessionTokenHash),
    index('admin_sessions_user_id_idx').on(table.userId),
    index('admin_sessions_expires_at_idx').on(table.expiresAt),
  ],
);

export const authTokens = pgTable(
  'auth_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    purpose: text('purpose').notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    attempts: integer('attempts').default(0).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'auth_tokens_purpose_ck',
      sql`${table.purpose} in ('email_verification', 'password_reset', 'pin_reset_otp')`,
    ),
    check('auth_tokens_hash_nonblank_ck', sql`length(btrim(${table.tokenHash})) > 0`),
    uniqueIndex('auth_tokens_hash_uq').on(table.tokenHash),
    index('auth_tokens_user_purpose_idx').on(table.userId, table.purpose),
    index('auth_tokens_expires_at_idx').on(table.expiresAt),
  ],
);
