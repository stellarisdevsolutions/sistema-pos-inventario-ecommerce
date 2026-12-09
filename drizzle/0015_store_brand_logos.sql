ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "store_logo_url" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "admin_logo_url" text DEFAULT '' NOT NULL;
