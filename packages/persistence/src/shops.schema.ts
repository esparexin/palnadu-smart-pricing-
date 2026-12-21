import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { adminUsers } from './auth.schema.js';

export const DEFAULT_SHOP_ID = '00000000-0000-4000-8000-000000000001';
export const DEFAULT_SHOP_SLUG = 'palnadu-smart-pricing';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const shops = pgTable(
  'shops',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    status: text('status').default('active').notNull(),
    isDefault: boolean('is_default').default(false).notNull(),
    tradingName: text('trading_name'),
    registeredAddress: text('registered_address'),
    contactEmail: text('contact_email'),
    contactPhone: text('contact_phone'),
    websiteUrl: text('website_url'),
    gstin: text('gstin'),
    logoUrl: text('logo_url'),
    quotationTerms: text('quotation_terms'),
    bankDetails: text('bank_details'),
    autoIssueQuotations: boolean('auto_issue_quotations').default(false).notNull(),
    responseTimeframe: text('response_timeframe'),
    categoriesConfigured: boolean('categories_configured').default(false).notNull(),
    termsVersion: text('terms_version'),
    privacyVersion: text('privacy_version'),
    termsAcceptedAt: timestamp('terms_accepted_at', { withTimezone: true }),
    termsAcceptedByUserId: uuid('terms_accepted_by_user_id').references(() => adminUsers.id, {
      onDelete: 'set null',
    }),
    idempotencyKey: text('idempotency_key'),
    createdByUserId: uuid('created_by_user_id').references(() => adminUsers.id, {
      onDelete: 'set null',
    }),
    ...timestamps,
  },
  (table) => [
    check('shops_status_ck', sql`${table.status} in ('active', 'suspended')`),
    check('shops_name_nonblank_ck', sql`length(btrim(${table.name})) > 0`),
    check('shops_slug_nonblank_ck', sql`length(btrim(${table.slug})) > 0`),
    check(
      'shops_terms_complete_ck',
      sql`(${table.termsVersion} is null and ${table.privacyVersion} is null and ${table.termsAcceptedAt} is null) or (${table.termsVersion} is not null and ${table.privacyVersion} is not null and ${table.termsAcceptedAt} is not null)`,
    ),
    uniqueIndex('shops_normalized_slug_uq').on(sql`lower(btrim(${table.slug}))`),
    uniqueIndex('shops_single_default_uq')
      .on(table.isDefault)
      .where(sql`${table.isDefault} = true`),
    uniqueIndex('shops_idempotency_uq')
      .on(table.idempotencyKey)
      .where(sql`${table.idempotencyKey} is not null`),
    index('shops_status_idx').on(table.status),
  ],
);

export const shopMemberships = pgTable(
  'shop_memberships',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shopId: uuid('shop_id')
      .notNull()
      .references(() => shops.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    status: text('status').default('active').notNull(),
    ...timestamps,
  },
  (table) => [
    check('shop_memberships_role_ck', sql`${table.role} in ('owner', 'operator', 'viewer')`),
    check('shop_memberships_status_ck', sql`${table.status} in ('active', 'suspended')`),
    uniqueIndex('shop_memberships_shop_user_uq').on(table.shopId, table.userId),
    index('shop_memberships_user_id_idx').on(table.userId),
    index('shop_memberships_shop_id_idx').on(table.shopId),
  ],
);
