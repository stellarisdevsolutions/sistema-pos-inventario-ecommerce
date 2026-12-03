import { normalizeWhatsappNumber } from "@/lib/phone";

export const STORE_NAME = process.env.NEXT_PUBLIC_STORE_NAME || "Aura Store";
export const STORE_SHORT_NAME = "Aura";
export const STORE_TAGLINE = "Catálogo en línea";
export const STORE_WHATSAPP_NUMBER = normalizeWhatsappNumber(
  process.env.NEXT_PUBLIC_WHATSAPP_PHONE || ""
);
export const STORE_PHONE_DISPLAY = process.env.NEXT_PUBLIC_STORE_PHONE || "";
export const STORE_EMAIL = process.env.NEXT_PUBLIC_STORE_EMAIL || "";
export const STORE_ADDRESS = process.env.NEXT_PUBLIC_STORE_ADDRESS || "";
export const STORE_FREE_SHIPPING_MIN_BS = 350;
export const STORE_DELIVERY_FEE_BS = 20;
