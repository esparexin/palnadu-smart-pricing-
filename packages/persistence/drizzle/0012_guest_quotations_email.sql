CREATE TABLE "guest_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_token_hash" text NOT NULL,
	"customer_name" text,
	"customer_email" text,
	"customer_phone" text,
	"verified_email" text,
	"email_verified_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guest_sessions_token_hash_nonblank_ck" CHECK (length(btrim("guest_sessions"."session_token_hash")) > 0)
);
--> statement-breakpoint
CREATE TABLE "guest_email_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"purpose" text NOT NULL,
	"email" text NOT NULL,
	"guest_session_id" uuid,
	"quotation_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guest_email_tokens_purpose_ck" CHECK ("guest_email_tokens"."purpose" in ('verify_email', 'recover_access', 'quotation_access')),
	CONSTRAINT "guest_email_tokens_email_nonblank_ck" CHECK (length(btrim("guest_email_tokens"."email")) > 0)
);
--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD COLUMN "guest_session_id" uuid;--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD COLUMN "email_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD COLUMN "email_delivery_status" text DEFAULT 'not_applicable' NOT NULL;--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD COLUMN "email_delivery_error" text;--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD COLUMN "email_delivery_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD COLUMN "last_email_attempt_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "guest_email_tokens" ADD CONSTRAINT "guest_email_tokens_guest_session_id_guest_sessions_id_fk" FOREIGN KEY ("guest_session_id") REFERENCES "public"."guest_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guest_email_tokens" ADD CONSTRAINT "guest_email_tokens_quotation_id_quotation_requests_id_fk" FOREIGN KEY ("quotation_id") REFERENCES "public"."quotation_requests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "guest_sessions_token_hash_uq" ON "guest_sessions" USING btree ("session_token_hash");--> statement-breakpoint
CREATE INDEX "guest_sessions_expires_at_idx" ON "guest_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "guest_sessions_verified_email_idx" ON "guest_sessions" USING btree (lower(btrim("verified_email")));--> statement-breakpoint
CREATE UNIQUE INDEX "guest_email_tokens_token_hash_uq" ON "guest_email_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "guest_email_tokens_email_idx" ON "guest_email_tokens" USING btree (lower(btrim("email")));--> statement-breakpoint
CREATE INDEX "guest_email_tokens_expires_at_idx" ON "guest_email_tokens" USING btree ("expires_at");--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD CONSTRAINT "quotation_requests_guest_session_id_guest_sessions_id_fk" FOREIGN KEY ("guest_session_id") REFERENCES "public"."guest_sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quotation_requests_guest_session_idx" ON "quotation_requests" USING btree ("guest_session_id");--> statement-breakpoint
ALTER TABLE "quotation_requests" ADD CONSTRAINT "quotation_requests_email_delivery_status_ck" CHECK ("quotation_requests"."email_delivery_status" in ('not_applicable', 'pending', 'sent', 'failed'));