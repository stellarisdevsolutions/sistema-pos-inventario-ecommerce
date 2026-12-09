import { cacheLife, cacheTag } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import {
  DEFAULT_STORE_SETTINGS,
  normalizeStoreSettings,
  type StoreSettings,
} from "@/lib/store-settings";

export const STORE_SETTINGS_CACHE_TAG = "store-settings";

export function isThemeSettingsLocked(): boolean {
  const raw = process.env.LOCK_THEME_SETTINGS?.trim().toLowerCase();
  return raw === "true" || raw === "1" || raw === "yes";
}

/**
 * Lee la configuración global persistida en PostgreSQL (`id = 1`).
 * Si aún no existe fila (o durante bootstrap), devuelve `DEFAULT_STORE_SETTINGS`.
 */
export async function getStoreSettings(): Promise<StoreSettings> {
  try {
    const row = await db.query.storeSettings.findFirst({
      where: eq(schema.storeSettings.id, 1),
    });
    return normalizeStoreSettings(row);
  } catch {
    return { ...DEFAULT_STORE_SETTINGS };
  }
}

/**
 * Variante cacheada para el layout raíz y metadata; se invalida de inmediato al guardar ajustes.
 */
export async function getCachedStoreSettings(): Promise<StoreSettings> {
  "use cache";
  cacheTag(STORE_SETTINGS_CACHE_TAG);
  cacheLife("hours");
  return getStoreSettings();
}
