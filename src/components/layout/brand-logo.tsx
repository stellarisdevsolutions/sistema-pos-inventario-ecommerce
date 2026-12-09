import { cn } from "@/lib/utils";

export function BrandLogo({
  variant,
  logoUrl,
  alt,
  className,
  iconClassName,
}: {
  variant: "store" | "admin";
  logoUrl?: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
}) {
  const cleanUrl = logoUrl?.trim();

  if (cleanUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={cleanUrl}
        alt={alt}
        className={cn("size-full object-contain", className)}
      />
    );
  }

  if (variant === "admin") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={cn("size-[62%]", iconClassName, className)}
      >
        <rect x="4.5" y="3.8" width="4.2" height="16.4" rx="1.2" fill="currentColor" />
        <path
          d="M9.8 11.2 L15.4 4.2 C15.6 3.9 15.9 3.8 16.2 3.8 H19.0 C19.5 3.8 19.8 4.4 19.4 4.8 L13.8 12.0 L19.5 19.2 C19.8 19.6 19.5 20.2 19.0 20.2 H16.1 C15.8 20.2 15.5 20.0 15.3 19.8 L9.8 12.8 Z"
          fill="currentColor"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("size-[62%]", iconClassName, className)}
    >
      <path
        d="M3.2 9.4 L5.0 4.6 C5.2 4.1 5.6 3.8 6.1 3.8 H17.9 C18.4 3.8 18.8 4.1 19.0 4.6 L20.8 9.4 V10.5 C20.8 11.9 19.6 13.0 18.1 13.0 C17.0 13.0 16.1 12.3 15.7 11.4 C15.2 12.3 14.2 13.0 13.0 13.0 H11.0 C9.8 13.0 8.8 12.3 8.3 11.4 C7.9 12.3 7.0 13.0 5.9 13.0 C4.4 13.0 3.2 11.9 3.2 10.5 Z"
        fill="currentColor"
      />
      <path
        d="M5.4 14.3 H18.6 V19.4 C18.6 20.0 18.1 20.5 17.5 20.5 H14.3 V16.6 C14.3 15.4 13.3 14.4 12.0 14.4 C10.7 14.4 9.7 15.4 9.7 16.6 V20.5 H6.5 C5.9 20.5 5.4 20.0 5.4 19.4 Z"
        fill="currentColor"
      />
    </svg>
  );
}
