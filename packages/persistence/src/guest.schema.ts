import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const guestSessions = pgTable(
  'guest_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sessionTokenHash: text('session_token_hash').notNull(),
    customerName: text('customer_name'),
    customerEmail: text('customer_email'),
    customerPhone: text('customer_phone'),
    verifiedEmail: text('verified_email'),
    emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ...timestamps,
  },
  (table) => [
    check(
      'guest_sessions_token_hash_nonblank_ck',
      sql`length(btrim(${table.sessionTokenHash})) > 0`,
    ),
    uniqueIndex('guest_sessions_token_hash_uq').on(table.sessionTokenHash),
    index('guest_sessions_expires_at_idx').on(table.expiresAt),
    index('guest_sessions_verified_email_idx').on(sql`lower(btrim(${table.verifiedEmail}))`),
  ],
);
