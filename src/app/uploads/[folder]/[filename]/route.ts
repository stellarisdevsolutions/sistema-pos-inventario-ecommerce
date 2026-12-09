import { readFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { getLocalUploadsRoot } from "@/lib/storage";

const ALLOWED_FOLDERS = new Set(["products", "categories", "branding"]);
const SAFE_WEBP_FILENAME = /^[A-Za-z0-9._-]+\.webp$/;

export async function GET(
  _request: Request,
  context: { params: Promise<{ folder: string; filename: string }> }
) {
  const { folder, filename } = await context.params;

  if (
    !ALLOWED_FOLDERS.has(folder) ||
    !SAFE_WEBP_FILENAME.test(filename) ||
    filename.includes("..")
  ) {
    return new Response(null, { status: 404 });
  }

  const root = getLocalUploadsRoot();
  const targetPath = resolve(/*turbopackIgnore: true*/ join(/*turbopackIgnore: true*/ root, folder, filename));
  if (!targetPath.startsWith(root + sep)) {
    return new Response(null, { status: 404 });
  }

  try {
    const bytes = await readFile(/*turbopackIgnore: true*/ targetPath);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
