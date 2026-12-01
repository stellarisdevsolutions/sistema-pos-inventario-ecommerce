CREATE TABLE IF NOT EXISTS "store_settings" (
  "id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
  "store_name" text DEFAULT 'Aura Store' NOT NULL,
  "store_tagline" text DEFAULT 'Catálogo en línea' NOT NULL,
  "store_phone" text DEFAULT '' NOT NULL,
  "store_whatsapp" text DEFAULT '' NOT NULL,
  "store_email" text DEFAULT '' NOT NULL,
  "store_address" text DEFAULT '' NOT NULL,
  "ticket_footer" text DEFAULT E'¡GRACIAS POR SU COMPRA!\nConserve este ticket para cualquier reclamo o garantía.' NOT NULL,
  "enable_variants" boolean DEFAULT true NOT NULL,
  "enable_card_payment" boolean DEFAULT false NOT NULL,
  "enable_other_payment" boolean DEFAULT false NOT NULL,
  "enable_storefront" boolean DEFAULT true NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "store_settings" DROP CONSTRAINT IF EXISTS "store_settings_singleton_id";
--> statement-breakpoint
ALTER TABLE "store_settings" ADD CONSTRAINT "store_settings_singleton_id" CHECK ("id" = 1);
