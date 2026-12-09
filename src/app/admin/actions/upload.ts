"use server";

import { randomUUID } from "node:crypto";
import { requireRole, type UserRole } from "@/lib/auth/session";
import { StorageConfigError, uploadImageToStorage, type StorageFolder } from "@/lib/storage";

export type UploadResult = { success: boolean; url?: string; error?: string };

const MAX_IMAGE_BYTES = 1024 * 1024;

async function uploadImage(
  formData: FormData,
  folder: StorageFolder,
  allowedRoles: UserRole[] = ["admin", "manager", "warehouse"]
): Promise<UploadResult> {
  try {
    await requireRole(allowedRoles);
    const file = formData.get("file");
    if (!(file instanceof File) || file.type !== "image/webp" ||
        file.size < 20 || file.size > MAX_IMAGE_BYTES) {
      return { success: false, error: "Selecciona una imagen WebP de hasta 1 MB." };
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (bytes.toString("ascii", 0, 4) !== "RIFF" ||
        bytes.toString("ascii", 8, 12) !== "WEBP" ||
        bytes.readUInt32LE(4) !== bytes.length - 8 ||
        !["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("ascii", 12, 16))) {
      return { success: false, error: "El archivo no tiene una cabecera WebP válida." };
    }

    const filename = `${randomUUID()}.webp`;
    const { url } = await uploadImageToStorage({ folder, filename, bytes });
    return { success: true, url };
  } catch (error) {
    if (error instanceof StorageConfigError) {
      return { success: false, error: error.message };
    }
    return { success: false, error: "No se pudo guardar la imagen." };
  }
}

export async function uploadProductImageAction(formData: FormData): Promise<UploadResult> {
  return uploadImage(formData, "products");
}

export async function uploadCategoryPhotoAction(formData: FormData): Promise<UploadResult> {
  return uploadImage(formData, "categories");
}

export async function uploadBrandLogoAction(formData: FormData): Promise<UploadResult> {
  return uploadImage(formData, "branding", ["admin"]);
}
