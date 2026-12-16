CREATE TABLE "auth_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"purpose" text NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_tokens_purpose_ck" CHECK ("auth_tokens"."purpose" in ('email_verification', 'password_reset')),
	CONSTRAINT "auth_tokens_hash_nonblank_ck" CHECK (length(btrim("auth_tokens"."token_hash")) > 0)
);
--> statement-breakpoint
ALTER TABLE "admin_users" ADD COLUMN "account_type" text DEFAULT 'shop_owner' NOT NULL;--> statement-breakpoint
ALTER TABLE "admin_users" ADD COLUMN "email_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_admin_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "auth_tokens_hash_uq" ON "auth_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "auth_tokens_user_purpose_idx" ON "auth_tokens" USING btree ("user_id","purpose");--> statement-breakpoint
CREATE INDEX "auth_tokens_expires_at_idx" ON "auth_tokens" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "admin_users_account_type_idx" ON "admin_users" USING btree ("account_type");--> statement-breakpoint
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_account_type_ck" CHECK ("admin_users"."account_type" in ('shop_owner', 'platform_admin'));--> statement-breakpoint
UPDATE "admin_users" SET "account_type" = 'platform_admin' WHERE "permissions" @> '["super_admin:manage"]'::jsonb;--> statement-breakpoint
UPDATE "admin_users" SET "email_verified_at" = "created_at" WHERE "email_verified_at" IS NULL;