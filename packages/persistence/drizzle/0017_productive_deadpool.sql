ALTER TABLE "auth_tokens" DROP CONSTRAINT "auth_tokens_purpose_ck";--> statement-breakpoint
ALTER TABLE "admin_users" ADD COLUMN "failed_login_attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "admin_users" ADD COLUMN "locked_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "auth_tokens" ADD COLUMN "attempts" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_failed_attempts_ck" CHECK ("admin_users"."failed_login_attempts" >= 0);--> statement-breakpoint
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_purpose_ck" CHECK ("auth_tokens"."purpose" in ('email_verification', 'password_reset', 'pin_reset_otp'));