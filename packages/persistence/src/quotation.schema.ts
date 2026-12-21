import { sql } from 'drizzle-orm';
import {
  bigint,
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
import type { CustomerAddress } from '@palnadu/contracts';
import { products, productVariants } from './catalogue.schema.js';
import { guestSessions } from './guest.schema.js';
import { DEFAULT_SHOP_ID, shops } from './shops.schema.js';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const quotationRequests = pgTable(
  'quotation_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shopId: uuid('shop_id')
      .default(DEFAULT_SHOP_ID)
      .notNull()
      .references(() => shops.id, { onDelete: 'restrict' }),
    referenceNumber: text('reference_number').notNull(),
    customerName: text('customer_name').notNull(),
    customerEmail: text('customer_email'),
    customerPhone: text('customer_phone'),
    customerAddress: jsonb('customer_address').$type<CustomerAddress | null>(),
    customerNotes: text('customer_notes'),
    status: text('status').default('submitted').notNull(),
    revisionNumber: integer('revision_number').default(0).notNull(),
    expectedResponseText: text('expected_response_text'),
    idempotencyKey: text('idempotency_key'),
    subtotalPaise: bigint('subtotal_paise', { mode: 'number' }).default(0).notNull(),
    discountTotalPaise: bigint('discount_total_paise', { mode: 'number' }).default(0).notNull(),
    grandTotalPaise: bigint('grand_total_paise', { mode: 'number' }).default(0).notNull(),
    companySnapshot: jsonb('company_snapshot'),
    deliveryStatus: text('delivery_status').default('not_applicable').notNull(),
    deliveryProviderId: text('delivery_provider_id'),
    deliveryError: text('delivery_error'),
    deliveryAttempts: integer('delivery_attempts').default(0).notNull(),
    lastDeliveryAttemptAt: timestamp('last_delivery_attempt_at', { withTimezone: true }),
    guestSessionId: uuid('guest_session_id').references(() => guestSessions.id, {
      onDelete: 'set null',
    }),
    emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
    emailDeliveryStatus: text('email_delivery_status').default('not_applicable').notNull(),
    emailDeliveryError: text('email_delivery_error'),
    emailDeliveryAttempts: integer('email_delivery_attempts').default(0).notNull(),
    lastEmailAttemptAt: timestamp('last_email_attempt_at', { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex('quotation_requests_shop_ref_uq').on(table.shopId, table.referenceNumber),
    uniqueIndex('quotation_requests_shop_idempotency_uq')
      .on(table.shopId, table.idempotencyKey)
      .where(sql`${table.idempotencyKey} is not null`),
    check(
      'quotation_requests_status_ck',
      sql`${table.status} in ('submitted', 'draft', 'issued', 'delivered', 'rejected')`,
    ),
    check(
      'quotation_requests_delivery_status_ck',
      sql`${table.deliveryStatus} in ('not_applicable', 'pending', 'sent', 'delivered', 'failed')`,
    ),
    check('quotation_requests_subtotal_nonnegative_ck', sql`${table.subtotalPaise} >= 0`),
    check('quotation_requests_discount_nonnegative_ck', sql`${table.discountTotalPaise} >= 0`),
    check('quotation_requests_grand_total_nonnegative_ck', sql`${table.grandTotalPaise} >= 0`),
    index('quotation_requests_status_idx').on(table.status),
    index('quotation_requests_shop_status_created_idx').on(
      table.shopId,
      table.status,
      table.createdAt,
    ),
    index('quotation_requests_created_at_idx').on(table.createdAt),
    index('quotation_requests_guest_session_idx').on(table.guestSessionId),
    check(
      'quotation_requests_email_delivery_status_ck',
      sql`${table.emailDeliveryStatus} in ('not_applicable', 'pending', 'sent', 'failed')`,
    ),
    check('quotation_requests_revision_nonnegative_ck', sql`${table.revisionNumber} >= 0`),
  ],
);

export const quotationItems = pgTable(
  'quotation_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    quotationId: uuid('quotation_id')
      .notNull()
      .references(() => quotationRequests.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'restrict' }),
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
    itemType: text('item_type').default('catalogue').notNull(),
    pricingStatus: text('pricing_status').default('quoted').notNull(),
    productName: text('product_name').notNull(),
    productSlug: text('product_slug').notNull(),
    variantModel: text('variant_model'),
    requestedSpecs: text('requested_specs'),
    sku: text('sku'),
    quantity: integer('quantity').default(1).notNull(),
    unit: text('unit').default('piece').notNull(),
    mrpPaise: bigint('mrp_paise', { mode: 'number' }).default(0).notNull(),
    offerPricePaise: bigint('offer_price_paise', { mode: 'number' }).default(0).notNull(),
    discountType: text('discount_type').default('none').notNull(),
    discountValue: bigint('discount_value', { mode: 'number' }).default(0).notNull(),
    discountAmountPaise: bigint('discount_amount_paise', { mode: 'number' }).default(0).notNull(),
    finalUnitPricePaise: bigint('final_unit_price_paise', { mode: 'number' }).default(0).notNull(),
    lineTotalPaise: bigint('line_total_paise', { mode: 'number' }).default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check('quotation_items_quantity_positive_ck', sql`${table.quantity} > 0`),
    check(
      'quotation_items_discount_type_ck',
      sql`${table.discountType} in ('none', 'fixed', 'percentage')`,
    ),
    check('quotation_items_mrp_nonnegative_ck', sql`${table.mrpPaise} >= 0`),
    check('quotation_items_offer_nonnegative_ck', sql`${table.offerPricePaise} >= 0`),
    check('quotation_items_discount_val_nonnegative_ck', sql`${table.discountValue} >= 0`),
    check('quotation_items_discount_amt_nonnegative_ck', sql`${table.discountAmountPaise} >= 0`),
    check('quotation_items_unit_price_nonnegative_ck', sql`${table.finalUnitPricePaise} >= 0`),
    check('quotation_items_line_total_nonnegative_ck', sql`${table.lineTotalPaise} >= 0`),
    index('quotation_items_quotation_id_idx').on(table.quotationId),
    index('quotation_items_product_id_idx').on(table.productId),
    check('quotation_items_item_type_ck', sql`${table.itemType} in ('catalogue', 'unlisted')`),
    check(
      'quotation_items_pricing_status_ck',
      sql`${table.pricingStatus} in ('quoted', 'price_awaited', 'not_available')`,
    ),
  ],
);

export const quotationRevisions = pgTable(
  'quotation_revisions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    quotationId: uuid('quotation_id')
      .notNull()
      .references(() => quotationRequests.id, { onDelete: 'cascade' }),
    shopId: uuid('shop_id')
      .default(DEFAULT_SHOP_ID)
      .notNull()
      .references(() => shops.id, { onDelete: 'restrict' }),
    revisionNumber: integer('revision_number').notNull(),
    subtotalPaise: bigint('subtotal_paise', { mode: 'number' }).default(0).notNull(),
    discountTotalPaise: bigint('discount_total_paise', { mode: 'number' }).default(0).notNull(),
    grandTotalPaise: bigint('grand_total_paise', { mode: 'number' }).default(0).notNull(),
    itemsSnapshot: jsonb('items_snapshot').notNull(),
    companySnapshot: jsonb('company_snapshot'),
    customerAddressSnapshot: jsonb('customer_address_snapshot').$type<CustomerAddress | null>(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('quotation_revisions_q_rev_uq').on(table.quotationId, table.revisionNumber),
    index('quotation_revisions_shop_idx').on(table.shopId),
  ],
);
