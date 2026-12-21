import { sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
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
import { DEFAULT_SHOP_ID, shops } from './shops.schema.js';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const brands = pgTable(
  'brands',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shopId: uuid('shop_id')
      .default(DEFAULT_SHOP_ID)
      .references(() => shops.id, { onDelete: 'restrict' }),
    scope: text('scope').default('shop').notNull(),
    visibility: text('visibility').default('private').notNull(),
    canonicalId: uuid('canonical_id').references((): AnyPgColumn => brands.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    aliases: jsonb('aliases').$type<string[]>().default([]).notNull(),
    ...timestamps,
  },
  (table) => [
    check('brands_scope_ck', sql`${table.scope} in ('global', 'shop')`),
    check(
      'brands_visibility_ck',
      sql`${table.visibility} in ('private', 'shared_pending', 'approved_global')`,
    ),
    check(
      'brands_scope_shop_ck',
      sql`(${table.scope} = 'global' and ${table.shopId} is null) or (${table.scope} = 'shop' and ${table.shopId} is not null)`,
    ),
    uniqueIndex('brands_shop_normalized_name_uq')
      .on(table.shopId, sql`lower(btrim(${table.name}))`)
      .where(sql`${table.shopId} is not null`),
    uniqueIndex('brands_shop_normalized_slug_uq')
      .on(table.shopId, sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.shopId} is not null`),
    uniqueIndex('brands_global_normalized_name_uq')
      .on(sql`lower(btrim(${table.name}))`)
      .where(sql`${table.scope} = 'global'`),
    uniqueIndex('brands_global_normalized_slug_uq')
      .on(sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.scope} = 'global'`),
    index('brands_shop_id_idx').on(table.shopId),
    index('brands_scope_visibility_idx').on(table.scope, table.visibility),
  ],
);

export const categories = pgTable(
  'categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shopId: uuid('shop_id')
      .default(DEFAULT_SHOP_ID)
      .references(() => shops.id, { onDelete: 'restrict' }),
    parentId: uuid('parent_id').references((): AnyPgColumn => categories.id, {
      onDelete: 'restrict',
    }),
    scope: text('scope').default('shop').notNull(),
    visibility: text('visibility').default('private').notNull(),
    canonicalId: uuid('canonical_id').references((): AnyPgColumn => categories.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    imageUrl: text('image_url'),
    displayOrder: integer('display_order').default(0).notNull(),
    status: text('status').default('active').notNull(),
    ...timestamps,
  },
  (table) => [
    check('categories_scope_ck', sql`${table.scope} in ('global', 'shop')`),
    check(
      'categories_visibility_ck',
      sql`${table.visibility} in ('private', 'shared_pending', 'approved_global')`,
    ),
    check('categories_status_ck', sql`${table.status} in ('active', 'archived')`),
    check(
      'categories_scope_shop_ck',
      sql`(${table.scope} = 'global' and ${table.shopId} is null) or (${table.scope} = 'shop' and ${table.shopId} is not null)`,
    ),
    check(
      'categories_no_self_parent_ck',
      sql`${table.parentId} is null or ${table.parentId} <> ${table.id}`,
    ),
    uniqueIndex('categories_shop_normalized_name_uq')
      .on(table.shopId, sql`lower(btrim(${table.name}))`)
      .where(sql`${table.shopId} is not null`),
    uniqueIndex('categories_shop_normalized_slug_uq')
      .on(table.shopId, sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.shopId} is not null`),
    uniqueIndex('categories_global_normalized_name_uq')
      .on(sql`lower(btrim(${table.name}))`)
      .where(sql`${table.scope} = 'global'`),
    uniqueIndex('categories_global_normalized_slug_uq')
      .on(sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.scope} = 'global'`),
    index('categories_shop_id_idx').on(table.shopId),
    index('categories_parent_id_idx').on(table.parentId),
    index('categories_scope_visibility_idx').on(table.scope, table.visibility),
    index('categories_status_order_idx').on(table.status, table.displayOrder, table.name),
  ],
);

export const shopEnabledCategories = pgTable(
  'shop_enabled_categories',
  {
    shopId: uuid('shop_id')
      .notNull()
      .references(() => shops.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('shop_enabled_categories_uq').on(table.shopId, table.categoryId),
    index('shop_enabled_categories_category_id_idx').on(table.categoryId),
  ],
);
