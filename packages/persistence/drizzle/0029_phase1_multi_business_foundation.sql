-- Phase 1: Additive multi-business catalogue, attribute metadata, optional identifiers, brand aliases, and expanded product relationships.

ALTER TABLE "brands"
  ADD COLUMN IF NOT EXISTS "aliases" jsonb DEFAULT '[]'::jsonb NOT NULL;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "shop_enabled_categories" (
  "shop_id" uuid NOT NULL REFERENCES "public"."shops"("id") ON DELETE cascade,
  "category_id" uuid NOT NULL REFERENCES "public"."categories"("id") ON DELETE cascade,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "shop_enabled_categories_uq"
  ON "shop_enabled_categories" USING btree ("shop_id", "category_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "shop_enabled_categories_category_id_idx"
  ON "shop_enabled_categories" USING btree ("category_id");
--> statement-breakpoint
ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "product_role" text DEFAULT 'main_product' NOT NULL,
  ADD COLUMN IF NOT EXISTS "mpn" text,
  ADD COLUMN IF NOT EXISTS "barcode" text,
  ADD COLUMN IF NOT EXISTS "gtin" text,
  ADD COLUMN IF NOT EXISTS "spec_review_required" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "products" DROP CONSTRAINT IF EXISTS "products_product_role_ck";
--> statement-breakpoint
ALTER TABLE "products"
  ADD CONSTRAINT "products_product_role_ck"
  CHECK ("products"."product_role" in ('main_product', 'accessory', 'component', 'spare_part', 'consumable'));
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "products_shop_brand_mpn_uq"
  ON "products" USING btree ("shop_id", "brand_id", lower(btrim("mpn")))
  WHERE "products"."brand_id" is not null and "products"."mpn" is not null;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "products_mpn_idx"
  ON "products" USING btree (lower(btrim("mpn")))
  WHERE "products"."mpn" is not null;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "products_barcode_idx"
  ON "products" USING btree (lower(btrim("barcode")))
  WHERE "products"."barcode" is not null;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "products_gtin_idx"
  ON "products" USING btree (lower(btrim("gtin")))
  WHERE "products"."gtin" is not null;
--> statement-breakpoint
ALTER TABLE "product_variants"
  ADD COLUMN IF NOT EXISTS "mpn" text,
  ADD COLUMN IF NOT EXISTS "barcode" text,
  ADD COLUMN IF NOT EXISTS "gtin" text;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "product_variants_product_mpn_uq"
  ON "product_variants" USING btree ("product_id", lower(btrim("mpn")))
  WHERE "product_variants"."mpn" is not null;
--> statement-breakpoint
ALTER TABLE "product_relationships" DROP CONSTRAINT IF EXISTS "product_relationships_type_ck";
--> statement-breakpoint
ALTER TABLE "product_relationships"
  ADD CONSTRAINT "product_relationships_type_ck"
  CHECK ("product_relationships"."relationship_type" in ('related', 'complementary', 'compatible', 'required_dependency', 'optional_accessory', 'recommended_upgrade', 'installation_requirement'));
--> statement-breakpoint
ALTER TABLE "master_models"
  ADD COLUMN IF NOT EXISTS "mpn" text,
  ADD COLUMN IF NOT EXISTS "barcode" text,
  ADD COLUMN IF NOT EXISTS "gtin" text;
--> statement-breakpoint
ALTER TABLE "master_attributes"
  ADD COLUMN IF NOT EXISTS "min_value" double precision,
  ADD COLUMN IF NOT EXISTS "max_value" double precision,
  ADD COLUMN IF NOT EXISTS "step_value" double precision,
  ADD COLUMN IF NOT EXISTS "validation_regex" text,
  ADD COLUMN IF NOT EXISTS "display_group" text,
  ADD COLUMN IF NOT EXISTS "is_searchable" boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS "is_filterable" boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS "is_displayable" boolean DEFAULT true NOT NULL,
  ADD COLUMN IF NOT EXISTS "schema_version" integer DEFAULT 1 NOT NULL;
--> statement-breakpoint
ALTER TABLE "master_attributes" DROP CONSTRAINT IF EXISTS "master_attributes_min_le_max_ck";
--> statement-breakpoint
ALTER TABLE "master_attributes"
  ADD CONSTRAINT "master_attributes_min_le_max_ck"
  CHECK ("master_attributes"."min_value" is null or "master_attributes"."max_value" is null or "master_attributes"."min_value" <= "master_attributes"."max_value");
--> statement-breakpoint
ALTER TABLE "product_form_templates"
  ADD COLUMN IF NOT EXISTS "schema_version" integer DEFAULT 1 NOT NULL;

