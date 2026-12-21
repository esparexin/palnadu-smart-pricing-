import { sql } from 'drizzle-orm';
import type { MasterAttributeOption, MasterConditionalRule } from '@palnadu/contracts';
import {
  type AnyPgColumn,
  boolean,
  check,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { brands, categories } from './catalogue-classification.schema.js';
import { shops } from './shops.schema.js';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const masterUnits = pgTable(
  'master_units',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shopId: uuid('shop_id').references(() => shops.id, { onDelete: 'cascade' }),
    scope: text('scope').default('shop').notNull(),
    visibility: text('visibility').default('private').notNull(),
    canonicalId: uuid('canonical_id').references((): AnyPgColumn => masterUnits.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    symbol: text('symbol').notNull(),
    slug: text('slug').notNull(),
    ...timestamps,
  },
  (table) => [
    check('master_units_scope_ck', sql`${table.scope} in ('global', 'shop')`),
    check(
      'master_units_visibility_ck',
      sql`${table.visibility} in ('private', 'shared_pending', 'approved_global')`,
    ),
    check(
      'master_units_scope_shop_ck',
      sql`(${table.scope} = 'global' and ${table.shopId} is null) or (${table.scope} = 'shop' and ${table.shopId} is not null)`,
    ),
    uniqueIndex('master_units_shop_slug_uq')
      .on(table.shopId, sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.shopId} is not null`),
    uniqueIndex('master_units_global_slug_uq')
      .on(sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.scope} = 'global'`),
    index('master_units_scope_visibility_idx').on(table.scope, table.visibility),
  ],
);

export const masterModels = pgTable(
  'master_models',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shopId: uuid('shop_id').references(() => shops.id, { onDelete: 'cascade' }),
    scope: text('scope').default('shop').notNull(),
    visibility: text('visibility').default('private').notNull(),
    canonicalId: uuid('canonical_id').references((): AnyPgColumn => masterModels.id, {
      onDelete: 'set null',
    }),
    brandId: uuid('brand_id').references(() => brands.id, { onDelete: 'set null' }),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    modelNumber: text('model_number'),
    mpn: text('mpn'),
    barcode: text('barcode'),
    gtin: text('gtin'),
    ...timestamps,
  },
  (table) => [
    check('master_models_scope_ck', sql`${table.scope} in ('global', 'shop')`),
    check(
      'master_models_visibility_ck',
      sql`${table.visibility} in ('private', 'shared_pending', 'approved_global')`,
    ),
    check(
      'master_models_scope_shop_ck',
      sql`(${table.scope} = 'global' and ${table.shopId} is null) or (${table.scope} = 'shop' and ${table.shopId} is not null)`,
    ),
    uniqueIndex('master_models_shop_slug_uq')
      .on(table.shopId, sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.shopId} is not null`),
    uniqueIndex('master_models_global_slug_uq')
      .on(sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.scope} = 'global'`),
    index('master_models_brand_id_idx').on(table.brandId),
    index('master_models_category_id_idx').on(table.categoryId),
    index('master_models_scope_visibility_idx').on(table.scope, table.visibility),
  ],
);

export const masterAttributes = pgTable(
  'master_attributes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shopId: uuid('shop_id').references(() => shops.id, { onDelete: 'cascade' }),
    scope: text('scope').default('shop').notNull(),
    visibility: text('visibility').default('private').notNull(),
    canonicalId: uuid('canonical_id').references((): AnyPgColumn => masterAttributes.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    valueType: text('value_type').default('text').notNull(),
    unitId: uuid('unit_id').references(() => masterUnits.id, { onDelete: 'set null' }),
    allowMultiple: boolean('allow_multiple').default(false).notNull(),
    options: jsonb('options').$type<MasterAttributeOption[]>().default([]).notNull(),
    conditionalRule: jsonb('conditional_rule').$type<MasterConditionalRule | null>(),
    minValue: doublePrecision('min_value'),
    maxValue: doublePrecision('max_value'),
    stepValue: doublePrecision('step_value'),
    validationRegex: text('validation_regex'),
    displayGroup: text('display_group'),
    isSearchable: boolean('is_searchable').default(true).notNull(),
    isFilterable: boolean('is_filterable').default(true).notNull(),
    isDisplayable: boolean('is_displayable').default(true).notNull(),
    schemaVersion: integer('schema_version').default(1).notNull(),
    ...timestamps,
  },
  (table) => [
    check('master_attributes_scope_ck', sql`${table.scope} in ('global', 'shop')`),
    check(
      'master_attributes_min_le_max_ck',
      sql`${table.minValue} is null or ${table.maxValue} is null or ${table.minValue} <= ${table.maxValue}`,
    ),
    check(
      'master_attributes_visibility_ck',
      sql`${table.visibility} in ('private', 'shared_pending', 'approved_global')`,
    ),
    check(
      'master_attributes_value_type_ck',
      sql`${table.valueType} in ('text', 'number', 'boolean', 'select', 'multi_select')`,
    ),
    check(
      'master_attributes_scope_shop_ck',
      sql`(${table.scope} = 'global' and ${table.shopId} is null) or (${table.scope} = 'shop' and ${table.shopId} is not null)`,
    ),
    uniqueIndex('master_attributes_shop_slug_uq')
      .on(table.shopId, sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.shopId} is not null`),
    uniqueIndex('master_attributes_global_slug_uq')
      .on(sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.scope} = 'global'`),
    index('master_attributes_scope_visibility_idx').on(table.scope, table.visibility),
  ],
);

export const categoryAttributes = pgTable(
  'category_attributes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    attributeId: uuid('attribute_id')
      .notNull()
      .references(() => masterAttributes.id, { onDelete: 'cascade' }),
    isRequired: boolean('is_required').default(false).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('category_attributes_category_attr_uq').on(table.categoryId, table.attributeId),
    index('category_attributes_category_id_idx').on(table.categoryId),
  ],
);
