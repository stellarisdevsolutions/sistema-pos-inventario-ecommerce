import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Store,
} from "lucide-react";
import { StorePage } from "@/components/store/store-page";
import { StorefrontDisabled } from "@/components/store/storefront-disabled";
import { normalizeWhatsappNumber } from "@/lib/phone";
import {
  formatSocialLabel,
  normalizeHttpUrl,
  normalizeSocialUrl,
  type SocialPlatform,
} from "@/lib/store-settings";
import { getStoreSettings } from "@/lib/store-settings-server";

const SOCIAL_META: {
  key: SocialPlatform;
  label: string;
  valueKey: "storeInstagram" | "storeFacebook" | "storeTiktok";
}[] = [
  { key: "instagram", label: "Instagram", valueKey: "storeInstagram" },
  { key: "facebook", label: "Facebook", valueKey: "storeFacebook" },
  { key: "tiktok", label: "TikTok", valueKey: "storeTiktok" },
];

async function NosotrosContent() {
  await connection();
  const settings = await getStoreSettings();
  if (!settings.enableStorefront) {
    return <StorefrontDisabled settings={settings} />;
  }

  const address = settings.storeAddress.trim();
  const phone = settings.storePhone.trim();
  const email = settings.storeEmail.trim();
  const hours = settings.storeHours.trim();
  const about = settings.storeAbout.trim();
  const mapsHref = normalizeHttpUrl(settings.storeMapsUrl);
  const whatsapp = normalizeWhatsappNumber(settings.storeWhatsapp);
  const socials = SOCIAL_META.map((item) => {
    const raw = settings[item.valueKey];
    const href = normalizeSocialUrl(raw, item.key);
    if (!href) return null;
    return {
      key: item.key,
      platform: item.label,
      handle: formatSocialLabel(raw, item.key),
      href,
    };
  }).filter((s): s is NonNullable<typeof s> => s !== null);

  return (
    <StorePage>
      <div className="space-y-6 sm:space-y-8 md:space-y-10">
        {/* Hero editorial de marca */}
        <section className="rounded-3xl store-hero-banner text-white p-6 sm:p-10 lg:p-12 relative overflow-hidden shadow-[0_14px_38px_rgba(12,70,81,0.2)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-store-primary/15 blur-3xl"
          />
          <div className="relative z-10 max-w-2xl space-y-4">
            <p className="inline-flex items-center border-l-[3px] border-store-primary pl-2.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-store-primary w-fit leading-tight">
              Sobre nosotros
            </p>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.06] text-white wrap-anywhere">
              Conoce {settings.storeName}
            </h1>

            <p className="text-[15px] sm:text-base text-white/85 leading-relaxed">
              Seleccionamos tecnología, audio y accesorios pensados para ofrecer
              calidad real, precios transparentes y atención cercana antes y
              después de cada compra.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/catalogo"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-store-primary hover:bg-store-primary-hover text-store-on-primary px-6 min-h-11 text-sm font-extrabold shadow-md transition-transform active:scale-95"
              >
                <span>Explorar catálogo</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contacto"
                className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-5 min-h-11 text-sm font-bold text-white transition-colors"
              >
                Ir a contacto
              </Link>
            </div>
          </div>
        </section>

        {/* 3 tarjetas de propuesta de valor */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: ShieldCheck,
              title: "Catálogo actualizado",
              desc: "Consulta disponibilidad real, precios claros y variantes disponibles directamente desde nuestra tienda en línea.",
            },
            {
              icon: CheckCircle2,
              title: "Compra clara y directa",
              desc: "Arma tu carrito o consúltanos con un solo toque para confirmar detalles y coordinar entrega o retiro en tienda.",
            },
            {
              icon: MessageCircle,
              title: "Atención cercana",
              desc: "Te orientamos personalmente por WhatsApp o en nuestro punto de atención para que elijas exactamente lo que buscas.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-3xl bg-white border border-store-border/80 p-5 sm:p-6 space-y-3 shadow-[0_2px_12px_rgba(12,70,81,0.04)]"
              >
                <span className="size-11 rounded-2xl bg-store-primary-tint text-store-ink flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="text-base sm:text-lg font-extrabold text-store-ink">
                  {item.title}
                </h2>
                <p className="text-sm sm:text-[15px] text-store-muted leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </section>

        {/* Bloque de historia + datos de tienda */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 rounded-3xl bg-white border border-store-border/80 p-6 sm:p-8 space-y-4 shadow-[0_2px_12px_rgba(12,70,81,0.04)] flex flex-col justify-between">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-store-ink-soft">
                <Store className="h-4 w-4" />
                <span>Nuestra forma de trabajar</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-store-ink tracking-tight">
                Una experiencia simple, transparente y enfocada en lo que
                necesitas
              </h2>
              {about ? (
                <p className="text-[15px] sm:text-base text-store-muted leading-relaxed whitespace-pre-line wrap-anywhere">
                  {about}
                </p>
              ) : (
                <>
                  <p className="text-[15px] sm:text-base text-store-muted leading-relaxed">
                    En {settings.storeName} cuidamos cada detalle desde la selección
                    de productos hasta la entrega. Nuestro catálogo web está conectado
                    directamente con nuestro inventario para mostrarte opciones reales,
                    colores y variantes disponibles sin rodeos.
                  </p>
                  <p className="text-[15px] sm:text-base text-store-muted leading-relaxed">
                    También puedes guardar tus favoritos en la lista de deseos para
                    compararlos cuando quieras y enviar tu consulta al instante.
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-store-ink-deep text-white p-6 sm:p-8 flex flex-col justify-between gap-5 shadow-md">
            <div className="space-y-4">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                Información de la tienda
              </h2>

              <div className="space-y-3 text-sm sm:text-[15px]">
                {(address || mapsHref) && (
                  <div className="flex items-start gap-3 text-white/85">
                    <MapPin className="h-4 w-4 text-store-primary shrink-0 mt-1" />
                    <div className="min-w-0 space-y-1 wrap-anywhere">
                      {address && <span className="block">{address}</span>}
                      {mapsHref && (
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center gap-1 text-sm font-bold text-store-primary hover:underline"
                        >
                          <span>Ver en Google Maps</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
                {hours && (
                  <div className="flex items-start gap-3 text-white/85">
                    <Clock className="h-4 w-4 text-store-primary shrink-0 mt-1" />
                    <span>{hours}</span>
                  </div>
                )}
                {phone && (
                  <div className="flex items-center gap-3 text-white/85">
                    <Phone className="h-4 w-4 text-store-primary shrink-0" />
                    <a
                      href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                      className="hover:text-white transition-colors"
                    >
                      {phone}
                    </a>
                  </div>
                )}
                {email && (
                  <div className="flex items-center gap-3 text-white/85">
                    <Mail className="h-4 w-4 text-store-primary shrink-0" />
                    <a
                      href={`mailto:${email}`}
                      className="hover:text-white transition-colors wrap-anywhere"
                    >
                      {email}
                    </a>
                  </div>
                )}
                {socials.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {socials.map((s) => (
                      <a
                        key={s.key}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-sm font-semibold text-white transition-colors"
                      >
                        <span>
                          {s.platform}: {s.handle}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                )}
                {!address &&
                  !mapsHref &&
                  !hours &&
                  !phone &&
                  !email &&
                  socials.length === 0 && (
                    <p className="text-white/75 leading-relaxed">
                      Atención disponible a través de nuestra tienda en línea y
                      página de contacto.
                    </p>
                  )}
              </div>
            </div>

            {whatsapp ? (
              <a
                href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                  `¡Hola ${settings.storeName}! Quiero hacer una consulta.`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-store-primary hover:bg-store-primary-hover text-store-on-primary px-5 h-11 text-sm font-extrabold transition-colors w-full sm:w-fit"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Escribir por WhatsApp</span>
              </a>
            ) : (
              <Link
                href="/contacto"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-store-primary hover:bg-store-primary-hover text-store-on-primary px-5 h-11 text-sm font-extrabold transition-colors w-full sm:w-fit"
              >
                <span>Ver contacto</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>
      </div>
    </StorePage>
  );
}

export default function NosotrosPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-store-surface/65 font-store pb-24 md:pb-0">
          <div className="h-14 md:h-[68px] bg-store-ink-soft" />
          <div className="hidden md:block h-11 bg-store-ink" />
          <div className="store-width py-6 sm:py-9 space-y-6">
            <div className="h-64 rounded-3xl bg-store-ink/20 animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-44 rounded-3xl bg-white border border-store-border/60 animate-pulse"
                />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <NosotrosContent />
    </Suspense>
  );
}
