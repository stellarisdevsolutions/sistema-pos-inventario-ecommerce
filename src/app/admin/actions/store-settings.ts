"use server";

import { revalidatePath, updateTag } from "next/cache";
import { and, count, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { adminActionError } from "@/lib/admin-action-error";
import { requireRole } from "@/lib/auth/session";
import {
  storeSettingsSchema,
  type StoreSettings,
} from "@/lib/store-settings";
import {
  getStoreSettings,
  STORE_SETTINGS_CACHE_TAG,
} from "@/lib/store-settings-server";

export async function getPublicStoreSettingsAction(): Promise<StoreSettings> {
  return getStoreSettings();
}

export async function getAdminStoreSettingsAction(): Promise<{
  success: boolean;
  settings?: StoreSettings;
  activeVariantProductsCount?: number;
  error?: string;
}> {
  try {
    await requireRole(["admin", "manager"]);

    const [settings, variantCountRows] = await Promise.all([
      getStoreSettings(),
      db
        .select({ total: count() })
        .from(schema.products)
        .where(
          and(
            eq(schema.products.isArchived, false),
            isNotNull(schema.products.modelCode)
          )
        ),
    ]);

    return {
      success: true,
      settings,
      activeVariantProductsCount: Number(variantCountRows[0]?.total ?? 0),
    };
  } catch (error) {
    return {
      success: false,
      error: adminActionError(error, "No se pudo cargar la configuración del negocio."),
    };
  }
}

export async function updateStoreSettingsAction(input: StoreSettings): Promise<{
  success: boolean;
  settings?: StoreSettings;
  error?: string;
}> {
  try {
    await requireRole(["admin"]);

    const parsed = storeSettingsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message || "Revisa los campos de configuración.",
      };
    }

    const next = parsed.data;
    const now = new Date();

    await db
      .insert(schema.storeSettings)
      .values({
        id: 1,
        ...next,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: schema.storeSettings.id,
        set: {
          ...next,
          updatedAt: now,
        },
      });

    try {
      updateTag(STORE_SETTINGS_CACHE_TAG);
      revalidatePath("/", "layout");
    } catch {
      // Ignorar fuera de contexto de request Next.js (tests/scripts)
    }

    return {
      success: true,
      settings: next,
    };
  } catch (error) {
    return {
      success: false,
      error: adminActionError(error, "No se pudo guardar la configuración del negocio."),
    };
  }
}
