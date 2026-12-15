import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { guestSessions } from './guest.schema.js';
import { quotationRequests } from './quotation.schema.js';

export const guestEmailTokens = pgTable(
  'guest_email_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tokenHash: text('token_hash').notNull(),
    purpose: text('purpose').notNull(),
    email: text('email').notNull(),
    guestSessionId: uuid('guest_session_id').references(() => guestSessions.id, {
      onDelete: 'cascade',
    }),
    quotationId: uuid('quotation_id').references(() => quotationRequests.id, {
      onDelete: 'set null',
    }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'guest_email_tokens_purpose_ck',
      sql`${table.purpose} in ('verify_email', 'recover_access', 'quotation_access')`,
    ),
    check('guest_email_tokens_email_nonblank_ck', sql`length(btrim(${table.email})) > 0`),
    uniqueIndex('guest_email_tokens_token_hash_uq').on(table.tokenHash),
    index('guest_email_tokens_email_idx').on(sql`lower(btrim(${table.email}))`),
    index('guest_email_tokens_expires_at_idx').on(table.expiresAt),
  ],
);
