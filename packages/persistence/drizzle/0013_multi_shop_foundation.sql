CREATE TABLE "shop_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shop_memberships_role_ck" CHECK ("shop_memberships"."role" in ('owner', 'operator', 'viewer')),
	CONSTRAINT "shop_memberships_status_ck" CHECK ("shop_memberships"."status" in ('active', 'suspended'))
);
--> statement-breakpoint
CREATE TABLE "shops" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"trading_name" text,
	"registered_address" text,
	"contact_email" text,
	"contact_phone" text,
	"website_url" text,
	"gstin" text,
	"logo_url" text,
	"quotation_terms" text,
	"bank_details" text,
	"terms_version" text,
	"privacy_version" text,
	"terms_accepted_at" timestamp with time zone,
	"terms_accepted_by_user_id" uuid,
	"idempotency_key" text,
	"created_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shops_status_ck" CHECK ("shops"."status" in ('active', 'suspended')),
	CONSTRAINT "shops_name_nonblank_ck" CHECK (length(btrim("shops"."name")) > 0),
	CONSTRAINT "shops_slug_nonblank_ck" CHECK (length(btrim("shops"."slug")) > 0),
	CONSTRAINT "shops_terms_complete_ck" CHECK (("shops"."terms_version" is null and "shops"."privacy_version" is null and "shops"."terms_accepted_at" is null) or ("shops"."terms_version" is not null and "shops"."privacy_version" is not null and "shops"."terms_accepted_at" is not null))
);
--> statement-breakpoint
DROP INDEX "brands_normalized_name_uq";--> statement-breakpoint
DROP INDEX "brands_normalized_slug_uq";--> statement-breakpoint
DROP INDEX "categories_normalized_name_uq";--> statement-breakpoint
DROP INDEX "categories_normalized_slug_uq";--> statement-breakpoint
DROP INDEX "product_variants_normalized_sku_uq";--> statement-breakpoint
DROP INDEX "products_normalized_slug_uq";--> statement-breakpoint
DROP INDEX "quotation_requests_ref_uq";--> statement-breakpoint
DROP INDEX "quotation_requests_idempotency_uq";--> statement-breakpoint
ALTER TABLE "brands" ADD COLUMN "shop_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL;--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "shop_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "shop_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "shop_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL;--> statement-breakpoint
ALTER TABLE "guest_sessions" ADD COLUMN "shop_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD COLUMN "shop_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL;--> statement-breakpoint
ALTER TABLE "import_batches" ADD COLUMN "shop_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL;--> statement-breakpoint
ALTER TABLE "shop_memberships" ADD CONSTRAINT "shop_memberships_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop_memberships" ADD CONSTRAINT "shop_memberships_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shops" ADD CONSTRAINT "shops_terms_accepted_by_user_id_admin_users_id_fk" FOREIGN KEY ("terms_accepted_by_user_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shops" ADD CONSTRAINT "shops_created_by_user_id_admin_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."admin_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "shop_memberships_shop_user_uq" ON "shop_memberships" USING btree ("shop_id","user_id");--> statement-breakpoint
CREATE INDEX "shop_memberships_user_id_idx" ON "shop_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "shop_memberships_shop_id_idx" ON "shop_memberships" USING btree ("shop_id");--> statement-breakpoint
CREATE UNIQUE INDEX "shops_normalized_slug_uq" ON "shops" USING btree (lower(btrim("slug")));--> statement-breakpoint
CREATE UNIQUE INDEX "shops_single_default_uq" ON "shops" USING btree ("is_default") WHERE "shops"."is_default" = true;--> statement-breakpoint
CREATE UNIQUE INDEX "shops_idempotency_uq" ON "shops" USING btree ("idempotency_key") WHERE "shops"."idempotency_key" is not null;--> statement-breakpoint
CREATE INDEX "shops_status_idx" ON "shops" USING btree ("status");--> statement-breakpoint
INSERT INTO "shops" (
	"id",
	"name",
	"slug",
	"status",
	"is_default",
	"trading_name",
	"registered_address",
	"contact_email",
	"contact_phone",
	"website_url",
	"gstin",
	"logo_url",
	"quotation_terms",
	"bank_details"
)
SELECT
	'00000000-0000-4000-8000-000000000001'::uuid,
	COALESCE(cs."company_name", 'Palnadu Solar & Electricals'),
	'palnadu-smart-pricing',
	'active',
	true,
	cs."trading_name",
	cs."registered_address",
	cs."contact_email",
	cs."contact_phone",
	cs."website_url",
	cs."gstin",
	cs."logo_url",
	cs."quotation_terms",
	cs."bank_details"
FROM (SELECT 1) AS seed
LEFT JOIN "company_settings" AS cs ON cs."id" = 'default'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "shop_memberships" ("shop_id", "user_id", "role", "status")
SELECT
	'00000000-0000-4000-8000-000000000001'::uuid,
	au."id",
	CASE
		WHEN au."permissions" @> '["admin:manage"]'::jsonb OR au."permissions" @> '["super_admin:manage"]'::jsonb THEN 'owner'
		ELSE 'operator'
	END,
	CASE
		WHEN au."status" = 'active' THEN 'active'
		ELSE 'suspended'
	END
FROM "admin_users" AS au
ON CONFLICT ("shop_id", "user_id") DO NOTHING;--> statement-breakpoint
ALTER TABLE "brands" ADD CONSTRAINT "brands_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guest_sessions" ADD CONSTRAINT "guest_sessions_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD CONSTRAINT "quotation_requests_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_batches" ADD CONSTRAINT "import_batches_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "brands_shop_normalized_name_uq" ON "brands" USING btree ("shop_id",lower(btrim("name")));--> statement-breakpoint
CREATE UNIQUE INDEX "brands_shop_normalized_slug_uq" ON "brands" USING btree ("shop_id",lower(btrim("slug")));--> statement-breakpoint
CREATE INDEX "brands_shop_id_idx" ON "brands" USING btree ("shop_id");--> statement-breakpoint
CREATE UNIQUE INDEX "categories_shop_normalized_name_uq" ON "categories" USING btree ("shop_id",lower(btrim("name")));--> statement-breakpoint
CREATE UNIQUE INDEX "categories_shop_normalized_slug_uq" ON "categories" USING btree ("shop_id",lower(btrim("slug")));--> statement-breakpoint
CREATE INDEX "categories_shop_id_idx" ON "categories" USING btree ("shop_id");--> statement-breakpoint
CREATE UNIQUE INDEX "product_variants_shop_normalized_sku_uq" ON "product_variants" USING btree ("shop_id",lower(btrim("sku"))) WHERE "product_variants"."sku" is not null;--> statement-breakpoint
CREATE INDEX "product_variants_shop_id_idx" ON "product_variants" USING btree ("shop_id");--> statement-breakpoint
CREATE UNIQUE INDEX "products_shop_normalized_slug_uq" ON "products" USING btree ("shop_id",lower(btrim("slug")));--> statement-breakpoint
CREATE INDEX "products_shop_status_name_idx" ON "products" USING btree ("shop_id","status","name");--> statement-breakpoint
CREATE INDEX "guest_sessions_shop_id_idx" ON "guest_sessions" USING btree ("shop_id");--> statement-breakpoint
CREATE UNIQUE INDEX "quotation_requests_shop_ref_uq" ON "quotation_requests" USING btree ("shop_id","reference_number");--> statement-breakpoint
CREATE UNIQUE INDEX "quotation_requests_shop_idempotency_uq" ON "quotation_requests" USING btree ("shop_id","idempotency_key") WHERE "quotation_requests"."idempotency_key" is not null;--> statement-breakpoint
CREATE INDEX "quotation_requests_shop_status_created_idx" ON "quotation_requests" USING btree ("shop_id","status","created_at");--> statement-breakpoint
CREATE INDEX "import_batches_shop_id_idx" ON "import_batches" USING btree ("shop_id");