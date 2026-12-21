import { sql } from 'drizzle-orm';
import type {
  MasterAttributeOption,
  MasterConditionalRule,
  TemplateFieldSection,
} from '@palnadu/contracts';
import {
  type AnyPgColumn,
  boolean,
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
import { categories } from './catalogue-classification.schema.js';
import { masterAttributes, masterUnits } from './master-data.schema.js';
import { shops } from './shops.schema.js';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const productFormTemplates = pgTable(
  'product_form_templates',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shopId: uuid('shop_id').references(() => shops.id, { onDelete: 'cascade' }),
    scope: text('scope').default('shop').notNull(),
    visibility: text('visibility').default('private').notNull(),
    sourceTemplateId: uuid('source_template_id').references(
      (): AnyPgColumn => productFormTemplates.id,
      { onDelete: 'set null' },
    ),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description'),
    isActive: boolean('is_active').default(true).notNull(),
    schemaVersion: integer('schema_version').default(1).notNull(),
    ...timestamps,
  },
  (table) => [
    check('product_form_templates_scope_ck', sql`${table.scope} in ('global', 'shop')`),
    check(
      'product_form_templates_visibility_ck',
      sql`${table.visibility} in ('private', 'shared_pending', 'approved_global')`,
    ),
    check(
      'product_form_templates_scope_shop_ck',
      sql`(${table.scope} = 'global' and ${table.shopId} is null) or (${table.scope} = 'shop' and ${table.shopId} is not null)`,
    ),
    uniqueIndex('product_form_templates_shop_slug_uq')
      .on(table.shopId, sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.shopId} is not null`),
    uniqueIndex('product_form_templates_global_slug_uq')
      .on(sql`lower(btrim(${table.slug}))`)
      .where(sql`${table.scope} = 'global'`),
    index('product_form_templates_scope_visibility_idx').on(table.scope, table.visibility),
  ],
);

export const productFormTemplateFields = pgTable(
  'product_form_template_fields',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    templateId: uuid('template_id')
      .notNull()
      .references(() => productFormTemplates.id, { onDelete: 'cascade' }),
    attributeId: uuid('attribute_id')
      .notNull()
      .references(() => masterAttributes.id, { onDelete: 'cascade' }),
    section: text('section').$type<TemplateFieldSection>().default('essential').notNull(),
    isRequired: boolean('is_required').default(false).notNull(),
    sortOrder: integer('sort_order').default(0).notNull(),
    defaultValue: jsonb('default_value').$type<unknown>(),
    labelOverride: text('label_override'),
    unitIdOverride: uuid('unit_id_override').references(() => masterUnits.id, {
      onDelete: 'set null',
    }),
    optionsOverride: jsonb('options_override').$type<MasterAttributeOption[] | null>(),
    conditionalRuleOverride: jsonb(
      'conditional_rule_override',
    ).$type<MasterConditionalRule | null>(),
    isVariantOption: boolean('is_variant_option').default(false).notNull(),
    ...timestamps,
  },
  (table) => [
    check(
      'product_form_template_fields_section_ck',
      sql`${table.section} in ('essential', 'additional')`,
    ),
    uniqueIndex('product_form_template_fields_tpl_attr_uq').on(table.templateId, table.attributeId),
    index('product_form_template_fields_template_id_idx').on(table.templateId),
  ],
);

export const categoryTemplateAssignments = pgTable(
  'category_template_assignments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    shopId: uuid('shop_id').references(() => shops.id, { onDelete: 'cascade' }),
    scope: text('scope').default('shop').notNull(),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'cascade' }),
    templateId: uuid('template_id')
      .notNull()
      .references(() => productFormTemplates.id, { onDelete: 'cascade' }),
    ...timestamps,
  },
  (table) => [
    check('category_template_assignments_scope_ck', sql`${table.scope} in ('global', 'shop')`),
    check(
      'category_template_assignments_scope_shop_ck',
      sql`(${table.scope} = 'global' and ${table.shopId} is null) or (${table.scope} = 'shop' and ${table.shopId} is not null)`,
    ),
    uniqueIndex('category_template_assignments_shop_cat_uq')
      .on(table.shopId, table.categoryId)
      .where(sql`${table.shopId} is not null`),
    uniqueIndex('category_template_assignments_global_cat_uq')
      .on(table.categoryId)
      .where(sql`${table.scope} = 'global'`),
    index('category_template_assignments_template_id_idx').on(table.templateId),
  ],
);
