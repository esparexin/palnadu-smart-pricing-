-- Stage B: Category metadata & authoritative lifecycle, shop category enablement state, and customer quotation address snapshots.

ALTER TABLE "categories"
  ADD COLUMN IF NOT EXISTS "description" text,
  ADD COLUMN IF NOT EXISTS "image_url" text,
  ADD COLUMN IF NOT EXISTS "display_order" integer DEFAULT 0 NOT NULL,
  ADD COLUMN IF NOT EXISTS "status" text DEFAULT 'active' NOT NULL;
--> statement-breakpoint
ALTER TABLE "categories" DROP CONSTRAINT IF EXISTS "categories_status_ck";
--> statement-breakpoint
ALTER TABLE "categories"
  ADD CONSTRAINT "categories_status_ck"
  CHECK ("categories"."status" in ('active', 'archived'));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "categories_status_order_idx"
  ON "categories" USING btree ("status", "display_order", "name");
--> statement-breakpoint
ALTER TABLE "shops"
  ADD COLUMN IF NOT EXISTS "categories_configured" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "quotation_requests"
  ADD COLUMN IF NOT EXISTS "customer_address" jsonb;
--> statement-breakpoint
ALTER TABLE "guest_sessions"
  ADD COLUMN IF NOT EXISTS "customer_address" jsonb;
--> statement-breakpoint
ALTER TABLE "quotation_revisions"
  ADD COLUMN IF NOT EXISTS "customer_address_snapshot" jsonb;
