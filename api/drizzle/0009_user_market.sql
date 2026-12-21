ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "market" text DEFAULT 'US' NOT NULL;--> statement-breakpoint
UPDATE "users" SET "market" = 'IN' WHERE "market" = 'US' AND "phone" ~ '^\+?91[6-9][0-9]{9}$';--> statement-breakpoint
UPDATE "conversations" c SET "reward_declined" = true FROM "users" u WHERE u."id" = c."helper_id" AND u."market" = 'IN' AND NOT c."reward_declined" AND NOT EXISTS (SELECT 1 FROM "helper_acceptances" a WHERE a."conversation_id" = c."id" AND a."outcome" IS NOT NULL);
