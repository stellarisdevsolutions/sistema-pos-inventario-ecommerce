import { z } from "zod";
import { SHOW_CARD_PAYMENT } from "@/lib/payment-methods";
import {
  COUNTRY_CODE,
  COUNTRY_CODE_DIGITS,
  normalizeWhatsappNumber,
} from "@/lib/phone";
import {
  DEFAULT_THEME_PALETTE,
  THEME_PALETTE_IDS,
  normalizeThemePalette,
  type ThemePaletteId,
} from "@/lib/theme-palettes";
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
  storeHours: string;
  storeMapsUrl: string;
  storeInstagram: string;
  storeFacebook: string;
  storeTiktok: string;
  storeAbout: string;
  ticketFooter: string;
  enableVariants: boolean;
  enableCardPayment: boolean;
  enableOtherPayment: boolean;
  enableStorefront: boolean;
  themePalette: ThemePaletteId;
  storeLogoUrl: string;
  adminLogoUrl: string;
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
  storeHours: "",
  storeMapsUrl: "",
  storeInstagram: "",
  storeFacebook: "",
  storeTiktok: "",
  storeAbout: "",
  ticketFooter: DEFAULT_TICKET_FOOTER,
  enableVariants: true,
  enableCardPayment: SHOW_CARD_PAYMENT,
  enableOtherPayment: false,
  enableStorefront: true,
  themePalette: DEFAULT_THEME_PALETTE,
  storeLogoUrl: "",
  adminLogoUrl: "",
};

export function normalizeHttpUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

const LOCAL_BRAND_LOGO_PATH_RE = /^\/uploads\/branding\/[A-Za-z0-9._-]+\.webp$/;

export function normalizeBrandLogoUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) {
    if (trimmed.includes("..") || !LOCAL_BRAND_LOGO_PATH_RE.test(trimmed)) {
      return null;
    }
    return trimmed;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol === "https:") {
      return url.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export type SocialPlatform = "instagram" | "facebook" | "tiktok";

export function normalizeSocialUrl(
  raw: string,
  platform: SocialPlatform
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed)) {
    return normalizeHttpUrl(trimmed);
  }

  // Evitar esquemas peligrosos (ej. javascript:, data:)
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return null;
  }

  const handle = trimmed.replace(/^@+/, "").replace(/^\/+|\/+$/g, "").trim();
  if (!handle || /\s/.test(handle)) return null;

  const encoded = encodeURIComponent(handle);
  if (platform === "instagram") return `https://instagram.com/${encoded}`;
  if (platform === "facebook") return `https://facebook.com/${encoded}`;
  return `https://www.tiktok.com/@${encoded}`;
}

export function formatSocialLabel(
  raw: string,
  platform: SocialPlatform
): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const fallbackName =
    platform === "instagram"
      ? "Instagram"
      : platform === "facebook"
        ? "Facebook"
        : "TikTok";

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed);
      const segment = url.pathname
        .split("/")
        .map((s) => s.trim())
        .filter(Boolean)[0];
      if (!segment) return fallbackName;
      if (platform === "instagram" || platform === "tiktok") {
        return segment.startsWith("@") ? segment : `@${segment}`;
      }
      return segment;
    } catch {
      return fallbackName;
    }
  }

  const clean = trimmed.replace(/^\/+|\/+$/g, "");
  if (platform === "instagram" || platform === "tiktok") {
    return clean.startsWith("@") ? clean : `@${clean}`;
  }
  return clean;
}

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
    .transform((value) => normalizeWhatsappNumber(value))
    .refine(
      (value) =>
        value.length === 0 ||
        (value.length >= COUNTRY_CODE_DIGITS.length + 6 && value.length <= 20),
      `Ingresa un número de WhatsApp válido (se aplicará ${COUNTRY_CODE} automáticamente).`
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
  storeHours: z
    .string()
    .trim()
    .max(160, "El horario no puede superar los 160 caracteres.")
    .default(""),
  storeMapsUrl: z
    .string()
    .trim()
    .max(500, "El enlace de Google Maps no puede superar los 500 caracteres.")
    .refine(
      (value) => value === "" || normalizeHttpUrl(value) !== null,
      "Ingresa un enlace válido de Google Maps (debe comenzar con http:// o https://)."
    )
    .default(""),
  storeInstagram: z
    .string()
    .trim()
    .max(160, "El usuario o enlace de Instagram no puede superar los 160 caracteres.")
    .default(""),
  storeFacebook: z
    .string()
    .trim()
    .max(160, "La página o enlace de Facebook no puede superar los 160 caracteres.")
    .default(""),
  storeTiktok: z
    .string()
    .trim()
    .max(160, "El usuario o enlace de TikTok no puede superar los 160 caracteres.")
    .default(""),
  storeAbout: z
    .string()
    .trim()
    .max(600, "La descripción de la tienda no puede superar los 600 caracteres.")
    .default(""),
  ticketFooter: z
    .string()
    .trim()
    .max(240, "El pie de ticket no puede superar los 240 caracteres."),
  enableVariants: z.boolean(),
  enableCardPayment: z.boolean(),
  enableOtherPayment: z.boolean(),
  enableStorefront: z.boolean(),
  themePalette: z.enum(THEME_PALETTE_IDS).default(DEFAULT_THEME_PALETTE),
  storeLogoUrl: z
    .string()
    .trim()
    .max(500, "La URL del logo de la tienda no puede superar los 500 caracteres.")
    .refine(
      (value) => normalizeBrandLogoUrl(value) !== null,
      "El logo de la tienda debe ser una ruta de branding válida o comenzar con https://."
    )
    .transform((value) => normalizeBrandLogoUrl(value) ?? "")
    .default(""),
  adminLogoUrl: z
    .string()
    .trim()
    .max(500, "La URL del logo del panel no puede superar los 500 caracteres.")
    .refine(
      (value) => normalizeBrandLogoUrl(value) !== null,
      "El logo del panel debe ser una ruta de branding válida o comenzar con https://."
    )
    .transform((value) => normalizeBrandLogoUrl(value) ?? "")
    .default(""),
});

export type StoreSettingsRow = Partial<Omit<StoreSettings, "themePalette">> & {
  themePalette?: string | null;
};

export function normalizeStoreSettings(
  row?: StoreSettingsRow | null
): StoreSettings {
  if (!row) return { ...DEFAULT_STORE_SETTINGS };
  return {
    storeName: row.storeName?.trim() || DEFAULT_STORE_SETTINGS.storeName,
    storeTagline: row.storeTagline ?? DEFAULT_STORE_SETTINGS.storeTagline,
    storePhone: row.storePhone ?? DEFAULT_STORE_SETTINGS.storePhone,
    storeWhatsapp: normalizeWhatsappNumber(
      row.storeWhatsapp ?? DEFAULT_STORE_SETTINGS.storeWhatsapp
    ),
    storeEmail: row.storeEmail ?? DEFAULT_STORE_SETTINGS.storeEmail,
    storeAddress: row.storeAddress ?? DEFAULT_STORE_SETTINGS.storeAddress,
    storeHours: row.storeHours ?? DEFAULT_STORE_SETTINGS.storeHours,
    storeMapsUrl: row.storeMapsUrl ?? DEFAULT_STORE_SETTINGS.storeMapsUrl,
    storeInstagram: row.storeInstagram ?? DEFAULT_STORE_SETTINGS.storeInstagram,
    storeFacebook: row.storeFacebook ?? DEFAULT_STORE_SETTINGS.storeFacebook,
    storeTiktok: row.storeTiktok ?? DEFAULT_STORE_SETTINGS.storeTiktok,
    storeAbout: row.storeAbout ?? DEFAULT_STORE_SETTINGS.storeAbout,
    ticketFooter: row.ticketFooter ?? DEFAULT_STORE_SETTINGS.ticketFooter,
    enableVariants: row.enableVariants ?? DEFAULT_STORE_SETTINGS.enableVariants,
    enableCardPayment: row.enableCardPayment ?? DEFAULT_STORE_SETTINGS.enableCardPayment,
    enableOtherPayment: row.enableOtherPayment ?? DEFAULT_STORE_SETTINGS.enableOtherPayment,
    enableStorefront: row.enableStorefront ?? DEFAULT_STORE_SETTINGS.enableStorefront,
    themePalette: normalizeThemePalette(row.themePalette),
    storeLogoUrl: normalizeBrandLogoUrl(row.storeLogoUrl ?? "") ?? "",
    adminLogoUrl: normalizeBrandLogoUrl(row.adminLogoUrl ?? "") ?? "",
  };
}
