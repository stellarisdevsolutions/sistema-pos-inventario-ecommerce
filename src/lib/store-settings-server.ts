import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import {
  DEFAULT_STORE_SETTINGS,
  normalizeStoreSettings,
  type StoreSettings,
} from "@/lib/store-settings";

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
