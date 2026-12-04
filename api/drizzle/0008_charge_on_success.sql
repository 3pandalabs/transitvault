ALTER TABLE "helper_acceptances" ADD COLUMN IF NOT EXISTS "stripe_customer_id" text;--> statement-breakpoint
ALTER TABLE "helper_acceptances" ADD COLUMN IF NOT EXISTS "stripe_payment_method_id" text;--> statement-breakpoint
ALTER TABLE "helper_acceptances" ADD COLUMN IF NOT EXISTS "charged_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "helper_acceptances" ADD COLUMN IF NOT EXISTS "charge_error" text;--> statement-breakpoint
ALTER TABLE "helper_acceptances" ADD COLUMN IF NOT EXISTS "cancelled_by" text;--> statement-breakpoint
ALTER TABLE "helper_acceptances" ADD COLUMN IF NOT EXISTS "cancel_reason" text;--> statement-breakpoint
ALTER TABLE "helper_acceptances" ADD COLUMN IF NOT EXISTS "cancelled_at" timestamp with time zone;
