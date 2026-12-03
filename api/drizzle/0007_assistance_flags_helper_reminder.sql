DO $$ BEGIN CREATE TYPE "public"."companion_gender_pref" AS ENUM('any', 'female', 'male'); EXCEPTION WHEN duplicate_object THEN null; END $$;--> statement-breakpoint
ALTER TABLE "conversations" ADD COLUMN IF NOT EXISTS "helper_reminder_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "needs" ADD COLUMN IF NOT EXISTS "wheelchair" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "needs" ADD COLUMN IF NOT EXISTS "first_time_flyer" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "needs" ADD COLUMN IF NOT EXISTS "companion_gender" "companion_gender_pref" DEFAULT 'any' NOT NULL;
