import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { masterModels } from './master-data.schema.js';
import { products, productVariants } from './catalogue.schema.js';

export const productImages = pgTable(
  'product_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id').references(() => productVariants.id, { onDelete: 'set null' }),
    url: text('url').notNull(),
    altText: text('alt_text').default('').notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    isPrimary: boolean('is_primary').default(false).notNull(),
    rightsStatus: text('rights_status').default('manual_upload').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'product_images_rights_status_ck',
      sql`${table.rightsStatus} in ('manual_upload', 'verified_commercial')`,
    ),
    check('product_images_sort_order_ck', sql`${table.sortOrder} >= 0`),
    index('product_images_product_id_idx').on(table.productId),
    index('product_images_variant_id_idx').on(table.variantId),
  ],
);

export const productRelationships = pgTable(
  'product_relationships',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sourceProductId: uuid('source_product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    targetProductId: uuid('target_product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    relationshipType: text('relationship_type').notNull(),
    confirmedByAdmin: boolean('confirmed_by_admin').default(true).notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      'product_relationships_type_ck',
      sql`${table.relationshipType} in ('related', 'complementary', 'compatible', 'required_dependency', 'optional_accessory', 'recommended_upgrade', 'installation_requirement')`,
    ),
    check(
      'product_relationships_no_self_ck',
      sql`${table.sourceProductId} <> ${table.targetProductId}`,
    ),
    uniqueIndex('product_relationships_source_target_type_uq').on(
      table.sourceProductId,
      table.targetProductId,
      table.relationshipType,
    ),
    index('product_relationships_target_id_idx').on(table.targetProductId),
  ],
);

export const productCompatibleModels = pgTable(
  'product_compatible_models',
  {
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    modelId: uuid('model_id')
      .notNull()
      .references(() => masterModels.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('product_compatible_models_uq').on(table.productId, table.modelId),
    index('product_compatible_models_model_id_idx').on(table.modelId),
  ],
);
