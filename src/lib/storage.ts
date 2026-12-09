import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { put } from "@vercel/blob";

export type StorageFolder = "products" | "categories" | "branding";
export type StorageProvider = "vercel-blob" | "s3" | "cloudinary" | "local";

/**
 * Error controlado de configuración de almacenamiento cuyos mensajes son seguros
 * para mostrar al administrador sin exponer credenciales ni detalles internos.
 */
export class StorageConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageConfigError";
  }
}

function cleanEnv(value: string | undefined): string {
  return value?.trim() ?? "";
}

function sanitizePrefix(raw: string | undefined): string {
  return cleanEnv(raw)
    .replaceAll("\\", "/")
    .split("/")
    .filter((seg) => seg && seg !== "." && seg !== "..")
    .join("/");
}

/**
 * Directorio raíz en disco para almacenamiento local o en VPS con volumen persistente.
 */
export function getLocalUploadsRoot(): string {
  const custom = cleanEnv(process.env.LOCAL_UPLOAD_DIR);
  return custom
    ? resolve(/*turbopackIgnore: true*/ custom)
    : resolve(/*turbopackIgnore: true*/ join(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads"));
}

/**
 * Determina el proveedor activo a partir de STORAGE_PROVIDER o detectando las
 * credenciales disponibles en variables de entorno.
 */
export function resolveStorageProvider(): StorageProvider {
  const explicit = cleanEnv(process.env.STORAGE_PROVIDER).toLowerCase();

  if (explicit && explicit !== "auto") {
    if (explicit === "vercel-blob" || explicit === "blob") return "vercel-blob";
    if (explicit === "s3" || explicit === "r2" || explicit === "minio") return "s3";
    if (explicit === "cloudinary") return "cloudinary";
    if (explicit === "local" || explicit === "vps") return "local";
    throw new StorageConfigError(
      `STORAGE_PROVIDER="${explicit}" no es válido. Usa: auto, vercel-blob, s3, cloudinary o local.`
    );
  }

  if (cleanEnv(process.env.BLOB_READ_WRITE_TOKEN)) return "vercel-blob";

  if (
    cleanEnv(process.env.S3_BUCKET) &&
    cleanEnv(process.env.S3_ACCESS_KEY_ID) &&
    cleanEnv(process.env.S3_SECRET_ACCESS_KEY) &&
    cleanEnv(process.env.S3_PUBLIC_URL)
  ) {
    return "s3";
  }

  if (
    cleanEnv(process.env.CLOUDINARY_CLOUD_NAME) &&
    cleanEnv(process.env.CLOUDINARY_API_KEY) &&
    cleanEnv(process.env.CLOUDINARY_API_SECRET)
  ) {
    return "cloudinary";
  }

  return "local";
}

async function uploadToVercelBlob(
  folder: StorageFolder,
  filename: string,
  bytes: Buffer
): Promise<string> {
  if (!cleanEnv(process.env.BLOB_READ_WRITE_TOKEN)) {
    throw new StorageConfigError(
      "Falta configurar BLOB_READ_WRITE_TOKEN para guardar imágenes en Vercel Blob."
    );
  }

  const prefix = sanitizePrefix(process.env.BLOB_PREFIX);
  const objectKey = [prefix, folder, filename].filter(Boolean).join("/");

  const blob = await put(objectKey, bytes, {
    access: "public",
    contentType: "image/webp",
    addRandomSuffix: false,
  });

  return blob.url;
}

async function uploadToS3(
  folder: StorageFolder,
  filename: string,
  bytes: Buffer
): Promise<string> {
  const bucket = cleanEnv(process.env.S3_BUCKET);
  const accessKeyId = cleanEnv(process.env.S3_ACCESS_KEY_ID);
  const secretAccessKey = cleanEnv(process.env.S3_SECRET_ACCESS_KEY);
  const publicUrlRaw = cleanEnv(process.env.S3_PUBLIC_URL);
  const endpoint = cleanEnv(process.env.S3_ENDPOINT);
  const region = cleanEnv(process.env.S3_REGION) || (endpoint ? "auto" : "us-east-1");
  const forcePathStyle = cleanEnv(process.env.S3_FORCE_PATH_STYLE).toLowerCase() === "true";

  if (!bucket || !accessKeyId || !secretAccessKey || !publicUrlRaw) {
    throw new StorageConfigError(
      "Faltan variables S3/R2 (S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY y S3_PUBLIC_URL)."
    );
  }

  let parsedPublicUrl: URL;
  try {
    parsedPublicUrl = new URL(publicUrlRaw);
  } catch {
    throw new StorageConfigError("S3_PUBLIC_URL debe ser una URL HTTPS válida.");
  }
  if (parsedPublicUrl.protocol !== "https:") {
    throw new StorageConfigError("S3_PUBLIC_URL debe usar protocolo HTTPS.");
  }

  const prefix = sanitizePrefix(process.env.S3_PREFIX);
  const objectKey = [prefix, folder, filename].filter(Boolean).join("/");

  const client = new S3Client({
    region,
    ...(endpoint ? { endpoint } : {}),
    forcePathStyle,
    credentials: { accessKeyId, secretAccessKey },
  });

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: bytes,
      ContentType: "image/webp",
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  const baseUrl = publicUrlRaw.replace(/\/+$/, "");
  return `${baseUrl}/${objectKey}`;
}

async function uploadToCloudinary(
  folder: StorageFolder,
  filename: string,
  bytes: Buffer
): Promise<string> {
  const cloudName = cleanEnv(process.env.CLOUDINARY_CLOUD_NAME);
  const apiKey = cleanEnv(process.env.CLOUDINARY_API_KEY);
  const apiSecret = cleanEnv(process.env.CLOUDINARY_API_SECRET);

  if (!cloudName || !apiKey || !apiSecret) {
    throw new StorageConfigError(
      "Faltan variables de Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)."
    );
  }

  const baseFolder = sanitizePrefix(process.env.CLOUDINARY_FOLDER) || "uploads";
  const targetFolder = `${baseFolder}/${folder}`;
  const publicId = filename.replace(/\.webp$/i, "");
  const timestamp = Math.floor(Date.now() / 1000).toString();

  const signaturePayload = `folder=${targetFolder}&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash("sha1").update(signaturePayload).digest("hex");

  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(bytes)], { type: "image/webp" }), filename);
  form.append("api_key", apiKey);
  form.append("timestamp", timestamp);
  form.append("folder", targetFolder);
  form.append("public_id", publicId);
  form.append("signature", signature);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });

  if (!response.ok) {
    throw new Error(`Cloudinary upload failed with HTTP ${response.status}`);
  }

  const data = (await response.json()) as { secure_url?: unknown };
  if (typeof data.secure_url !== "string" || !data.secure_url.startsWith("https://")) {
    throw new Error("Cloudinary returned an invalid URL");
  }

  return data.secure_url;
}

async function uploadToLocal(
  folder: StorageFolder,
  filename: string,
  bytes: Buffer
): Promise<string> {
  if (process.env.VERCEL === "1") {
    throw new StorageConfigError(
      "En Vercel el disco es efímero. Configura Vercel Blob, S3/R2 o Cloudinary en las variables de entorno."
    );
  }

  const directory = join(getLocalUploadsRoot(), folder);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, filename), bytes, { flag: "wx" });

  return `/uploads/${folder}/${filename}`;
}

/**
 * Sube un WebP validado al proveedor de almacenamiento configurado por entorno.
 */
export async function uploadImageToStorage(params: {
  folder: StorageFolder;
  filename: string;
  bytes: Buffer;
}): Promise<{ url: string; provider: StorageProvider }> {
  const provider = resolveStorageProvider();

  if (provider === "vercel-blob") {
    return {
      provider,
      url: await uploadToVercelBlob(params.folder, params.filename, params.bytes),
    };
  }

  if (provider === "s3") {
    return {
      provider,
      url: await uploadToS3(params.folder, params.filename, params.bytes),
    };
  }

  if (provider === "cloudinary") {
    return {
      provider,
      url: await uploadToCloudinary(params.folder, params.filename, params.bytes),
    };
  }

  return {
    provider,
    url: await uploadToLocal(params.folder, params.filename, params.bytes),
  };
}
