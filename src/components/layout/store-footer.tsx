"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/layout/brand-logo";
import { useStoreSettings } from "@/context/store-settings-context";
import { normalizeSocialUrl, type SocialPlatform } from "@/lib/store-settings";

const FOOTER_SOCIALS: {
  key: SocialPlatform;
  label: string;
  valueKey: "storeInstagram" | "storeFacebook" | "storeTiktok";
}[] = [
  { key: "instagram", label: "Instagram", valueKey: "storeInstagram" },
  { key: "facebook", label: "Facebook", valueKey: "storeFacebook" },
  { key: "tiktok", label: "TikTok", valueKey: "storeTiktok" },
];

export function StoreFooter() {
  const { settings } = useStoreSettings();
  const contactLine = [settings.storeAddress, settings.storePhone]
    .filter(Boolean)
    .join(" · ");
  const hours = settings.storeHours.trim();
  const socials = FOOTER_SOCIALS.map((item) => {
    const href = normalizeSocialUrl(settings[item.valueKey], item.key);
    return href ? { key: item.key, label: item.label, href } : null;
  }).filter((s): s is NonNullable<typeof s> => s !== null);

  return (
    <footer className="mt-auto bg-store-ink-deep text-store-on-ink border-t border-white/10">
      <div className="store-width grid grid-cols-2 lg:grid-cols-12 gap-x-4 gap-y-7 sm:gap-8 py-9 sm:py-12">
        <div className="col-span-2 lg:col-span-5 min-w-0 space-y-3 [overflow-wrap:anywhere]">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <span
              className={`size-8 rounded-xl flex items-center justify-center shrink-0 overflow-hidden ${
                settings.storeLogoUrl
                  ? "bg-white p-0.5"
                  : "bg-store-primary text-store-on-primary"
              }`}
            >
              <BrandLogo
                variant="store"
                logoUrl={settings.storeLogoUrl}
                alt={settings.storeName}
              />
            </span>
            <span className="store-wordmark text-white">
              {settings.storeName}
            </span>
          </Link>
          <p className="text-sm text-white/75 max-w-sm leading-relaxed">
            Catálogo en línea con stock verificado en tienda y atención directa
            para confirmar tu pedido rápidamente.
          </p>
          {contactLine && (
            <p className="text-sm text-white/70 max-w-sm leading-relaxed">{contactLine}</p>
          )}
          {hours && (
            <p className="text-sm text-white/70 max-w-sm leading-relaxed">{hours}</p>
          )}
          {socials.length > 0 && (
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              {socials.map((s) => (
                <a
                  key={s.key}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-white/80 hover:text-store-primary transition-colors"
                >
                  {s.label}
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-3 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white/90">
            Tienda
          </h3>
          <nav aria-label="Tienda" className="flex flex-col gap-2.5 text-sm">
            <Link
              href="/catalogo"
              className="text-white/75 hover:text-white transition-colors"
            >
              Catálogo completo
            </Link>
            <Link
              href="/deseos"
              className="text-white/75 hover:text-white transition-colors"
            >
              Lista de deseos
            </Link>
            <Link
              href="/carrito"
              className="text-white/75 hover:text-white transition-colors"
            >
              Mi carrito
            </Link>
          </nav>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white/90">
            Información
          </h3>
          <nav aria-label="Información" className="flex flex-col gap-2.5 text-sm">
            <Link
              href="/nosotros"
              className="text-white/75 hover:text-white transition-colors"
            >
              Nosotros
            </Link>
            <Link
              href="/contacto"
              className="text-white/75 hover:text-white transition-colors"
            >
              Contacto
            </Link>
          </nav>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-white/90">
            Administración
          </h3>
          <nav
            aria-label="Administración"
            className="flex flex-col gap-2.5 text-sm"
          >
            <Link
              href="/portal"
              className="text-store-primary hover:underline font-semibold transition-colors"
            >
              Acceso al panel →
            </Link>
          </nav>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="store-width py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-white/70 [overflow-wrap:anywhere]">
          <span>
            © {new Date().getFullYear()} {settings.storeName}. Todos los derechos
            reservados.
          </span>
          <span>Precios expresados en moneda local</span>
        </div>
      </div>
    </footer>
  );
}
