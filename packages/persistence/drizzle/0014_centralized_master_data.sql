CREATE TABLE "category_attributes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"attribute_id" uuid NOT NULL,
	"is_required" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "master_attributes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid,
	"scope" text DEFAULT 'shop' NOT NULL,
	"visibility" text DEFAULT 'private' NOT NULL,
	"canonical_id" uuid,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"value_type" text DEFAULT 'text' NOT NULL,
	"unit_id" uuid,
	"allow_multiple" boolean DEFAULT false NOT NULL,
	"options" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"conditional_rule" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "master_attributes_scope_ck" CHECK ("master_attributes"."scope" in ('global', 'shop')),
	CONSTRAINT "master_attributes_visibility_ck" CHECK ("master_attributes"."visibility" in ('private', 'shared_pending', 'approved_global')),
	CONSTRAINT "master_attributes_value_type_ck" CHECK ("master_attributes"."value_type" in ('text', 'number', 'boolean', 'select', 'multi_select')),
	CONSTRAINT "master_attributes_scope_shop_ck" CHECK (("master_attributes"."scope" = 'global' and "master_attributes"."shop_id" is null) or ("master_attributes"."scope" = 'shop' and "master_attributes"."shop_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "master_models" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid,
	"scope" text DEFAULT 'shop' NOT NULL,
	"visibility" text DEFAULT 'private' NOT NULL,
	"canonical_id" uuid,
	"brand_id" uuid,
	"category_id" uuid,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"model_number" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "master_models_scope_ck" CHECK ("master_models"."scope" in ('global', 'shop')),
	CONSTRAINT "master_models_visibility_ck" CHECK ("master_models"."visibility" in ('private', 'shared_pending', 'approved_global')),
	CONSTRAINT "master_models_scope_shop_ck" CHECK (("master_models"."scope" = 'global' and "master_models"."shop_id" is null) or ("master_models"."scope" = 'shop' and "master_models"."shop_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "master_units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid,
	"scope" text DEFAULT 'shop' NOT NULL,
	"visibility" text DEFAULT 'private' NOT NULL,
	"canonical_id" uuid,
	"name" text NOT NULL,
	"symbol" text NOT NULL,
	"slug" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "master_units_scope_ck" CHECK ("master_units"."scope" in ('global', 'shop')),
	CONSTRAINT "master_units_visibility_ck" CHECK ("master_units"."visibility" in ('private', 'shared_pending', 'approved_global')),
	CONSTRAINT "master_units_scope_shop_ck" CHECK (("master_units"."scope" = 'global' and "master_units"."shop_id" is null) or ("master_units"."scope" = 'shop' and "master_units"."shop_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "product_compatible_models" (
	"product_id" uuid NOT NULL,
	"model_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "brands_shop_normalized_name_uq";--> statement-breakpoint
DROP INDEX "brands_shop_normalized_slug_uq";--> statement-breakpoint
DROP INDEX "categories_shop_normalized_name_uq";--> statement-breakpoint
DROP INDEX "categories_shop_normalized_slug_uq";--> statement-breakpoint
ALTER TABLE "brands" ALTER COLUMN "shop_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ALTER COLUMN "shop_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "brands" ADD COLUMN "scope" text DEFAULT 'shop' NOT NULL;--> statement-breakpoint
ALTER TABLE "brands" ADD COLUMN "visibility" text DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE "brands" ADD COLUMN "canonical_id" uuid;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "scope" text DEFAULT 'shop' NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "visibility" text DEFAULT 'private' NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "canonical_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "model_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "unit_id" uuid;--> statement-breakpoint
ALTER TABLE "category_attributes" ADD CONSTRAINT "category_attributes_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category_attributes" ADD CONSTRAINT "category_attributes_attribute_id_master_attributes_id_fk" FOREIGN KEY ("attribute_id") REFERENCES "public"."master_attributes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_attributes" ADD CONSTRAINT "master_attributes_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_attributes" ADD CONSTRAINT "master_attributes_canonical_id_master_attributes_id_fk" FOREIGN KEY ("canonical_id") REFERENCES "public"."master_attributes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_attributes" ADD CONSTRAINT "master_attributes_unit_id_master_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."master_units"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_models" ADD CONSTRAINT "master_models_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_models" ADD CONSTRAINT "master_models_canonical_id_master_models_id_fk" FOREIGN KEY ("canonical_id") REFERENCES "public"."master_models"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_models" ADD CONSTRAINT "master_models_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_models" ADD CONSTRAINT "master_models_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_units" ADD CONSTRAINT "master_units_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "master_units" ADD CONSTRAINT "master_units_canonical_id_master_units_id_fk" FOREIGN KEY ("canonical_id") REFERENCES "public"."master_units"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_compatible_models" ADD CONSTRAINT "product_compatible_models_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_compatible_models" ADD CONSTRAINT "product_compatible_models_model_id_master_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."master_models"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "category_attributes_category_attr_uq" ON "category_attributes" USING btree ("category_id","attribute_id");--> statement-breakpoint
CREATE INDEX "category_attributes_category_id_idx" ON "category_attributes" USING btree ("category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "master_attributes_shop_slug_uq" ON "master_attributes" USING btree ("shop_id",lower(btrim("slug"))) WHERE "master_attributes"."shop_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "master_attributes_global_slug_uq" ON "master_attributes" USING btree (lower(btrim("slug"))) WHERE "master_attributes"."scope" = 'global';--> statement-breakpoint
CREATE INDEX "master_attributes_scope_visibility_idx" ON "master_attributes" USING btree ("scope","visibility");--> statement-breakpoint
CREATE UNIQUE INDEX "master_models_shop_slug_uq" ON "master_models" USING btree ("shop_id",lower(btrim("slug"))) WHERE "master_models"."shop_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "master_models_global_slug_uq" ON "master_models" USING btree (lower(btrim("slug"))) WHERE "master_models"."scope" = 'global';--> statement-breakpoint
CREATE INDEX "master_models_brand_id_idx" ON "master_models" USING btree ("brand_id");--> statement-breakpoint
CREATE INDEX "master_models_category_id_idx" ON "master_models" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "master_models_scope_visibility_idx" ON "master_models" USING btree ("scope","visibility");--> statement-breakpoint
CREATE UNIQUE INDEX "master_units_shop_slug_uq" ON "master_units" USING btree ("shop_id",lower(btrim("slug"))) WHERE "master_units"."shop_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "master_units_global_slug_uq" ON "master_units" USING btree (lower(btrim("slug"))) WHERE "master_units"."scope" = 'global';--> statement-breakpoint
CREATE INDEX "master_units_scope_visibility_idx" ON "master_units" USING btree ("scope","visibility");--> statement-breakpoint
CREATE UNIQUE INDEX "product_compatible_models_uq" ON "product_compatible_models" USING btree ("product_id","model_id");--> statement-breakpoint
CREATE INDEX "product_compatible_models_model_id_idx" ON "product_compatible_models" USING btree ("model_id");--> statement-breakpoint
ALTER TABLE "brands" ADD CONSTRAINT "brands_canonical_id_brands_id_fk" FOREIGN KEY ("canonical_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_canonical_id_categories_id_fk" FOREIGN KEY ("canonical_id") REFERENCES "public"."categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_model_id_master_models_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."master_models"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_unit_id_master_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."master_units"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "brands_global_normalized_name_uq" ON "brands" USING btree (lower(btrim("name"))) WHERE "brands"."scope" = 'global';--> statement-breakpoint
CREATE UNIQUE INDEX "brands_global_normalized_slug_uq" ON "brands" USING btree (lower(btrim("slug"))) WHERE "brands"."scope" = 'global';--> statement-breakpoint
CREATE INDEX "brands_scope_visibility_idx" ON "brands" USING btree ("scope","visibility");--> statement-breakpoint
CREATE UNIQUE INDEX "categories_global_normalized_name_uq" ON "categories" USING btree (lower(btrim("name"))) WHERE "categories"."scope" = 'global';--> statement-breakpoint
CREATE UNIQUE INDEX "categories_global_normalized_slug_uq" ON "categories" USING btree (lower(btrim("slug"))) WHERE "categories"."scope" = 'global';--> statement-breakpoint
CREATE INDEX "categories_scope_visibility_idx" ON "categories" USING btree ("scope","visibility");--> statement-breakpoint
CREATE INDEX "products_model_id_idx" ON "products" USING btree ("model_id");--> statement-breakpoint
CREATE UNIQUE INDEX "brands_shop_normalized_name_uq" ON "brands" USING btree ("shop_id",lower(btrim("name"))) WHERE "brands"."shop_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "brands_shop_normalized_slug_uq" ON "brands" USING btree ("shop_id",lower(btrim("slug"))) WHERE "brands"."shop_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "categories_shop_normalized_name_uq" ON "categories" USING btree ("shop_id",lower(btrim("name"))) WHERE "categories"."shop_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "categories_shop_normalized_slug_uq" ON "categories" USING btree ("shop_id",lower(btrim("slug"))) WHERE "categories"."shop_id" is not null;--> statement-breakpoint
ALTER TABLE "brands" ADD CONSTRAINT "brands_scope_ck" CHECK ("brands"."scope" in ('global', 'shop'));--> statement-breakpoint
ALTER TABLE "brands" ADD CONSTRAINT "brands_visibility_ck" CHECK ("brands"."visibility" in ('private', 'shared_pending', 'approved_global'));--> statement-breakpoint
ALTER TABLE "brands" ADD CONSTRAINT "brands_scope_shop_ck" CHECK (("brands"."scope" = 'global' and "brands"."shop_id" is null) or ("brands"."scope" = 'shop' and "brands"."shop_id" is not null));--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_scope_ck" CHECK ("categories"."scope" in ('global', 'shop'));--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_visibility_ck" CHECK ("categories"."visibility" in ('private', 'shared_pending', 'approved_global'));--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_scope_shop_ck" CHECK (("categories"."scope" = 'global' and "categories"."shop_id" is null) or ("categories"."scope" = 'shop' and "categories"."shop_id" is not null));--> statement-breakpoint
INSERT INTO "master_units" ("shop_id", "scope", "visibility", "name", "symbol", "slug")
VALUES
	(NULL, 'global', 'approved_global', 'Piece', 'pc', 'piece'),
	(NULL, 'global', 'approved_global', 'Unit', 'unit', 'unit'),
	(NULL, 'global', 'approved_global', 'Set', 'set', 'set'),
	(NULL, 'global', 'approved_global', 'Box', 'box', 'box'),
	(NULL, 'global', 'approved_global', 'Pair', 'pair', 'pair'),
	(NULL, 'global', 'approved_global', 'Meter', 'm', 'meter'),
	(NULL, 'global', 'approved_global', 'Roll', 'roll', 'roll'),
	(NULL, 'global', 'approved_global', 'Kilogram', 'kg', 'kilogram'),
	(NULL, 'global', 'approved_global', 'Liter', 'L', 'liter')
ON CONFLICT DO NOTHING;