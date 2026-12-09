"use client";

import { useState } from "react";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProductThumbnail({
  src,
  alt,
  className,
  showEmptyLabel = false,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  showEmptyLabel?: boolean;
}) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const cleanSrc = src?.trim() || null;

  if (!cleanSrc || failedSource === cleanSrc) {
    return (
      <span
        role="img"
        aria-label={`Sin imagen: ${alt}`}
        className={cn(
          "grid place-items-center bg-admin-raised text-admin-muted select-none",
          className
        )}
      >
        {showEmptyLabel ? (
          <span className="flex flex-col items-center justify-center gap-1.5 px-2 text-center">
            <ImageOff className="size-7 text-admin-muted/45" aria-hidden />
            <span className="text-[11px] font-medium text-admin-muted/75">
              Sin imagen
            </span>
          </span>
        ) : (
          <ImageOff className="size-4 text-admin-muted/65" aria-hidden />
        )}
      </span>
    );
  }

  // The admin accepts both remote URLs and local uploads.
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={cleanSrc}
      alt={alt}
      className={className}
      onError={() => setFailedSource(cleanSrc)}
      loading="lazy"
    />
  );
}
