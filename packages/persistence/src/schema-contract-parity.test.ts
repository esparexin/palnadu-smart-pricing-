import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  AdminUserStatusSchema,
  CategoryStatusSchema,
  ImportModeSchema,
  MasterDataScopeSchema,
  PricingDiscountTypeSchema,
  ProductRelationshipTypeSchema,
  ProductRoleSchema,
  ProductStatusSchema,
  QuotationDeliveryStatusSchema,
  QuotationLineItemTypeSchema,
  QuotationStatusSchema,
  ShopMembershipRoleSchema,
  ShopMembershipStatusSchema,
  ShopStatusSchema,
} from '@palnadu/contracts';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));

async function extractCheckEnum(schemaFile: string, constraintName: string): Promise<string[]> {
  const source = await readFile(join(SRC_DIR, schemaFile), 'utf8');
  const escaped = constraintName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`check\\([\\s\\S]*?'${escaped}'[\\s\\S]*?in\\s*\\(([^)]+)\\)`, 'm');
  const match = re.exec(source);
  if (!match) {
    throw new Error(`Missing CHECK constraint "${constraintName}" in ${schemaFile}`);
  }
  return Array.from(match[1].matchAll(/'([^']+)'/g), (m) => m[1]);
}

describe('Drizzle CHECK constraint <-> @palnadu/contracts enum parity', () => {
  it('keeps database enum CHECK constraints identical to canonical contract schemas', async () => {
    const pairs: Array<[string, string, readonly string[]]> = [
      ['catalogue.schema.ts', 'products_status_ck', ProductStatusSchema.options],
      ['catalogue.schema.ts', 'products_product_role_ck', ProductRoleSchema.options],
      ['catalogue.schema.ts', 'products_discount_type_ck', PricingDiscountTypeSchema.options],
      [
        'catalogue-relations.schema.ts',
        'product_relationships_type_ck',
        ProductRelationshipTypeSchema.options,
      ],
      ['catalogue-classification.schema.ts', 'brands_scope_ck', MasterDataScopeSchema.options],
      ['catalogue-classification.schema.ts', 'categories_scope_ck', MasterDataScopeSchema.options],
      ['catalogue-classification.schema.ts', 'categories_status_ck', CategoryStatusSchema.options],
      ['shops.schema.ts', 'shops_status_ck', ShopStatusSchema.options],
      ['shops.schema.ts', 'shop_memberships_role_ck', ShopMembershipRoleSchema.options],
      ['shops.schema.ts', 'shop_memberships_status_ck', ShopMembershipStatusSchema.options],
      ['quotation.schema.ts', 'quotation_requests_status_ck', QuotationStatusSchema.options],
      [
        'quotation.schema.ts',
        'quotation_requests_delivery_status_ck',
        QuotationDeliveryStatusSchema.options,
      ],
      ['quotation.schema.ts', 'quotation_items_item_type_ck', QuotationLineItemTypeSchema.options],
      ['import.schema.ts', 'import_batches_mode_ck', ImportModeSchema.options],
      ['auth.schema.ts', 'admin_users_status_ck', AdminUserStatusSchema.options],
      ['master-data.schema.ts', 'master_units_scope_ck', MasterDataScopeSchema.options],
      ['master-data.schema.ts', 'master_models_scope_ck', MasterDataScopeSchema.options],
      ['master-data.schema.ts', 'master_attributes_scope_ck', MasterDataScopeSchema.options],
      [
        'form-templates.schema.ts',
        'product_form_templates_scope_ck',
        MasterDataScopeSchema.options,
      ],
    ];

    for (const [file, constraint, expected] of pairs) {
      const dbValues = await extractCheckEnum(file, constraint);
      expect(dbValues, `${file}:${constraint}`).toEqual([...expected]);
    }
  });
});
