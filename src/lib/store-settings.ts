import { z } from "zod";
import { SHOW_CARD_PAYMENT } from "@/lib/payment-methods";
import {
  STORE_ADDRESS,
  STORE_EMAIL,
  STORE_NAME,
  STORE_PHONE_DISPLAY,
  STORE_TAGLINE,
  STORE_WHATSAPP_NUMBER,
} from "@/lib/store-config";

export interface StoreSettings {
  storeName: string;
  storeTagline: string;
  storePhone: string;
  storeWhatsapp: string;
  storeEmail: string;
  storeAddress: string;
  ticketFooter: string;
  enableVariants: boolean;
  enableCardPayment: boolean;
  enableOtherPayment: boolean;
  enableStorefront: boolean;
}

export const DEFAULT_TICKET_FOOTER =
  "¡GRACIAS POR SU COMPRA!\nConserve este ticket para cualquier reclamo o garantía.";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: STORE_NAME,
  storeTagline: STORE_TAGLINE,
  storePhone: STORE_PHONE_DISPLAY,
  storeWhatsapp: STORE_WHATSAPP_NUMBER,
  storeEmail: STORE_EMAIL,
  storeAddress: STORE_ADDRESS,
  ticketFooter: DEFAULT_TICKET_FOOTER,
  enableVariants: true,
  enableCardPayment: SHOW_CARD_PAYMENT,
  enableOtherPayment: false,
  enableStorefront: true,
};

export const storeSettingsSchema = z.object({
  storeName: z
    .string()
    .trim()
    .min(1, "El nombre del negocio es obligatorio.")
    .max(80, "El nombre no puede superar los 80 caracteres."),
  storeTagline: z
    .string()
    .trim()
    .max(120, "El eslogan no puede superar los 120 caracteres."),
  storePhone: z
    .string()
    .trim()
    .max(40, "El teléfono no puede superar los 40 caracteres."),
  storeWhatsapp: z
    .string()
    .trim()
    .transform((value) => value.replace(/\D/g, ""))
    .refine(
      (value) => value.length === 0 || (value.length >= 7 && value.length <= 20),
      "Ingresa un número de WhatsApp válido (solo dígitos, código de país + número)."
    ),
  storeEmail: z
    .string()
    .trim()
    .max(120, "El correo no puede superar los 120 caracteres.")
    .refine(
      (value) => value === "" || z.string().email().safeParse(value).success,
      "Ingresa un correo electrónico válido."
    ),
  storeAddress: z
    .string()
    .trim()
    .max(200, "La dirección no puede superar los 200 caracteres."),
  ticketFooter: z
    .string()
    .trim()
    .max(240, "El pie de ticket no puede superar los 240 caracteres."),
  enableVariants: z.boolean(),
  enableCardPayment: z.boolean(),
  enableOtherPayment: z.boolean(),
  enableStorefront: z.boolean(),
});

export function normalizeStoreSettings(
  row?: Partial<StoreSettings> | null
): StoreSettings {
  if (!row) return { ...DEFAULT_STORE_SETTINGS };
  return {
    storeName: row.storeName?.trim() || DEFAULT_STORE_SETTINGS.storeName,
    storeTagline: row.storeTagline ?? DEFAULT_STORE_SETTINGS.storeTagline,
    storePhone: row.storePhone ?? DEFAULT_STORE_SETTINGS.storePhone,
    storeWhatsapp: (row.storeWhatsapp ?? DEFAULT_STORE_SETTINGS.storeWhatsapp).replace(/\D/g, ""),
    storeEmail: row.storeEmail ?? DEFAULT_STORE_SETTINGS.storeEmail,
    storeAddress: row.storeAddress ?? DEFAULT_STORE_SETTINGS.storeAddress,
    ticketFooter: row.ticketFooter ?? DEFAULT_STORE_SETTINGS.ticketFooter,
    enableVariants: row.enableVariants ?? DEFAULT_STORE_SETTINGS.enableVariants,
    enableCardPayment: row.enableCardPayment ?? DEFAULT_STORE_SETTINGS.enableCardPayment,
    enableOtherPayment: row.enableOtherPayment ?? DEFAULT_STORE_SETTINGS.enableOtherPayment,
    enableStorefront: row.enableStorefront ?? DEFAULT_STORE_SETTINGS.enableStorefront,
  };
}
