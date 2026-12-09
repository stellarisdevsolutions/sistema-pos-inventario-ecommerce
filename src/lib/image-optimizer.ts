import imageCompression from "browser-image-compression";

export interface CompressionResult {
  file: File;
  previewUrl: string;
  originalSizeKB: number;
  compressedSizeKB: number;
  savingsPercent: number;
}

async function compressToWebPBlob(
  file: File,
  compressionOptions: {
    maxSizeMB: number;
    maxWidthOrHeight: number;
    useWebWorker: boolean;
    fileType: string;
    initialQuality: number;
  }
): Promise<File> {
  const compressedBlob = await imageCompression(file, compressionOptions);
  if (compressedBlob.type && compressedBlob.type !== "image/webp") {
    throw new Error("El navegador no generó formato WebP.");
  }

  const baseName = (file.name.replace(/\.[^/.]+$/, "") || "imagen").trim();
  const webpName = `${baseName}.webp`;

  return new File([compressedBlob], webpName, {
    type: "image/webp",
    lastModified: Date.now(),
  });
}

/**
 * Optimiza una imagen física directamente en el navegador del usuario utilizando
 * los recursos del dispositivo (Canvas / Web Worker).
 * La comprime y convierte a formato .webp ligero para subir al servidor / CDN.
 */
export async function optimizeImageToWebP(
  file: File,
  options?: {
    maxWidthOrHeight?: number;
    maxSizeMB?: number;
    quality?: number;
  }
): Promise<CompressionResult> {
  const originalSizeKB = Math.round(file.size / 1024);

  const baseOptions = {
    maxSizeMB: options?.maxSizeMB ?? 0.55,
    maxWidthOrHeight: options?.maxWidthOrHeight ?? 1400,
    fileType: "image/webp",
    initialQuality: options?.quality ?? 0.85,
  };

  let compressedFile: File;
  try {
    compressedFile = await compressToWebPBlob(file, { ...baseOptions, useWebWorker: true });
  } catch {
    try {
      compressedFile = await compressToWebPBlob(file, { ...baseOptions, useWebWorker: false });
    } catch (error) {
      console.error("Error optimizando imagen a WebP en el navegador:", error);
      throw new Error("No se pudo optimizar la imagen en este navegador. Prueba con otra foto JPG, PNG o WebP.");
    }
  }

  const compressedSizeKB = Math.max(1, Math.round(compressedFile.size / 1024));
  const savingsPercent =
    originalSizeKB > 0
      ? Math.round(((originalSizeKB - compressedSizeKB) / originalSizeKB) * 100)
      : 0;

  return {
    file: compressedFile,
    previewUrl: "",
    originalSizeKB,
    compressedSizeKB,
    savingsPercent: Math.max(0, savingsPercent),
  };
}

/**
 * Optimiza un logo (PNG, JPG, WebP o SVG) a WebP limpio de hasta 512x512 px
 * manteniendo transparencia para header, sidebar y favicon.
 */
export async function optimizeLogoToWebP(file: File): Promise<CompressionResult> {
  const isSvg =
    file.type === "image/svg+xml" || /\.svg$/i.test(file.name.trim());

  if (!isSvg) {
    return optimizeImageToWebP(file, {
      maxWidthOrHeight: 512,
      maxSizeMB: 0.35,
      quality: 0.92,
    });
  }

  const originalSizeKB = Math.max(1, Math.round(file.size / 1024));
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(new Error("No se pudo cargar el archivo SVG."));
      element.src = objectUrl;
    });

    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("El navegador no soporta renderizado Canvas.");
    }

    const srcWidth = img.naturalWidth || img.width || size;
    const srcHeight = img.naturalHeight || img.height || size;
    const scale = Math.min(size / srcWidth, size / srcHeight);
    const drawWidth = Math.max(1, Math.round(srcWidth * scale));
    const drawHeight = Math.max(1, Math.round(srcHeight * scale));
    const offsetX = Math.round((size - drawWidth) / 2);
    const offsetY = Math.round((size - drawHeight) / 2);

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result && result.type === "image/webp") {
            resolve(result);
          } else {
            reject(new Error("El navegador no generó un logo WebP."));
          }
        },
        "image/webp",
        0.95
      );
    });

    const baseName = (file.name.replace(/\.[^/.]+$/, "") || "logo").trim();
    const webpFile = new File([blob], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });
    const compressedSizeKB = Math.max(1, Math.round(webpFile.size / 1024));
    const savingsPercent =
      originalSizeKB > 0
        ? Math.max(
            0,
            Math.round(((originalSizeKB - compressedSizeKB) / originalSizeKB) * 100)
          )
        : 0;

    return {
      file: webpFile,
      previewUrl: "",
      originalSizeKB,
      compressedSizeKB,
      savingsPercent,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
