ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "store_hours" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "store_maps_url" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "store_instagram" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "store_facebook" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "store_tiktok" text DEFAULT '' NOT NULL;
--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "store_about" text DEFAULT '' NOT NULL;
