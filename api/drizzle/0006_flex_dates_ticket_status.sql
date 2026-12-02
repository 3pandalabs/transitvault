DO $$ BEGIN CREATE TYPE "public"."ticket_status" AS ENUM('booked', 'planning'); EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
ALTER TABLE "needs" ADD COLUMN IF NOT EXISTS "date_flex_days" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "needs" ADD COLUMN IF NOT EXISTS "ticket_status" "ticket_status" DEFAULT 'booked' NOT NULL;