import Link from "next/link";
import { Globe, Mail, MapPin, MessageCircle, Phone, Store } from "lucide-react";
import { normalizeWhatsappNumber } from "@/lib/phone";
import type { StoreSettings } from "@/lib/store-settings";

export function StorefrontDisabled({ settings }: { settings: StoreSettings }) {
  const cleanPhone = settings.storePhone.trim();
  const cleanWhatsapp = normalizeWhatsappNumber(settings.storeWhatsapp);
  const cleanEmail = settings.storeEmail.trim();
  const cleanAddress = settings.storeAddress.trim();

  return (
    <div className="min-h-screen bg-store-bg text-store-text font-store flex flex-col items-center justify-center p-6">
      <main className="w-full max-w-lg rounded-2xl border border-store-border bg-store-surface p-8 text-center space-y-6">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-store-bg border border-store-border text-store-ink">
          <Store className="size-6" aria-hidden />
        </div>

        <div className="space-y-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-store-muted">
            <Globe className="size-3.5" aria-hidden />
            <span>Tienda en línea pausada</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-store-text">
            {settings.storeName}
          </h1>
          {settings.storeTagline.trim() && (
            <p className="text-sm text-store-muted">{settings.storeTagline}</p>
          )}
        </div>

        <p className="text-sm text-store-muted leading-relaxed">
          Nuestro catálogo en línea no se encuentra disponible temporalmente. Puedes comunicarte
          directamente con nosotros por nuestros canales de atención.
        </p>

        {(cleanPhone || cleanWhatsapp || cleanEmail || cleanAddress) && (
          <div className="rounded-xl border border-store-border bg-store-bg p-4 text-left space-y-2.5 text-sm">
            {cleanPhone && (
              <div className="flex items-center gap-2.5">
                <Phone className="size-4 text-store-muted shrink-0" aria-hidden />
                <a
                  className="store-text-action"
                  href={`tel:${cleanPhone.replace(/[^+\d]/g, "")}`}
                >
                  {cleanPhone}
                </a>
              </div>
            )}
            {cleanWhatsapp && (
              <div className="flex items-center gap-2.5">
                <MessageCircle className="size-4 text-store-muted shrink-0" aria-hidden />
                <a
                  className="store-text-action"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(`Hola, ${settings.storeName}.`)}`}
                >
                  Consultar por WhatsApp
                </a>
              </div>
            )}
            {cleanEmail && (
              <div className="flex items-center gap-2.5">
                <Mail className="size-4 text-store-muted shrink-0" aria-hidden />
                <a className="store-text-action" href={`mailto:${cleanEmail}`}>
                  {cleanEmail}
                </a>
              </div>
            )}
            {cleanAddress && (
              <div className="flex items-start gap-2.5">
                <MapPin className="size-4 text-store-muted shrink-0 mt-0.5" aria-hidden />
                <span>{cleanAddress}</span>
              </div>
            )}
          </div>
        )}

        <div className="pt-2 border-t border-store-border">
          <Link href="/portal" className="store-text-action text-sm">
            Acceso al panel administrativo →
          </Link>
        </div>
      </main>
    </div>
  );
}
