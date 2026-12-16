CREATE TABLE "quotation_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quotation_id" uuid NOT NULL,
	"shop_id" uuid DEFAULT '00000000-0000-4000-8000-000000000001' NOT NULL,
	"revision_number" integer NOT NULL,
	"subtotal_paise" bigint DEFAULT 0 NOT NULL,
	"discount_total_paise" bigint DEFAULT 0 NOT NULL,
	"grand_total_paise" bigint DEFAULT 0 NOT NULL,
	"items_snapshot" jsonb NOT NULL,
	"company_snapshot" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "quotation_items" ALTER COLUMN "product_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "shops" ADD COLUMN "auto_issue_quotations" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "shops" ADD COLUMN "response_timeframe" text;--> statement-breakpoint
ALTER TABLE "quotation_items" ADD COLUMN "item_type" text DEFAULT 'catalogue' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotation_items" ADD COLUMN "pricing_status" text DEFAULT 'quoted' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotation_items" ADD COLUMN "requested_specs" text;--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD COLUMN "revision_number" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD COLUMN "expected_response_text" text;--> statement-breakpoint
ALTER TABLE "quotation_revisions" ADD CONSTRAINT "quotation_revisions_quotation_id_quotation_requests_id_fk" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotation_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quotation_revisions" ADD CONSTRAINT "quotation_revisions_shop_id_shops_id_fk" FOREIGN KEY ("shop_id") REFERENCES "public"."shops"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "quotation_revisions_q_rev_uq" ON "quotation_revisions" USING btree ("quotation_id","revision_number");--> statement-breakpoint
CREATE INDEX "quotation_revisions_shop_idx" ON "quotation_revisions" USING btree ("shop_id");--> statement-breakpoint
ALTER TABLE "quotation_items" ADD CONSTRAINT "quotation_items_item_type_ck" CHECK ("quotation_items"."item_type" in ('catalogue', 'unlisted'));--> statement-breakpoint
ALTER TABLE "quotation_items" ADD CONSTRAINT "quotation_items_pricing_status_ck" CHECK ("quotation_items"."pricing_status" in ('quoted', 'price_awaited', 'not_available'));--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD CONSTRAINT "quotation_requests_revision_nonnegative_ck" CHECK ("quotation_requests"."revision_number" >= 0);