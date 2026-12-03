"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
} from "lucide-react";
import { StorePage } from "@/components/store/store-page";
import { useStoreSettings } from "@/context/store-settings-context";
import { normalizeWhatsappNumber } from "@/lib/phone";
import {
  formatSocialLabel,
  normalizeHttpUrl,
  normalizeSocialUrl,
  type SocialPlatform,
} from "@/lib/store-settings";

const QUICK_TOPICS = [
  "Consultar disponibilidad de un producto",
  "Consultar envío o retiro en tienda",
  "Necesito asesoría para elegir",
];

const SOCIAL_META: { key: SocialPlatform; label: string; valueKey: "storeInstagram" | "storeFacebook" | "storeTiktok" }[] = [
  { key: "instagram", label: "Instagram", valueKey: "storeInstagram" },
  { key: "facebook", label: "Facebook", valueKey: "storeFacebook" },
  { key: "tiktok", label: "TikTok", valueKey: "storeTiktok" },
];

export function ContactoClient() {
  const { settings } = useStoreSettings();
  const [message, setMessage] = useState("");
  const phone = settings.storePhone.trim();
  const email = settings.storeEmail.trim();
  const address = settings.storeAddress.trim();
  const hours = settings.storeHours.trim();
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
  const whatsappOnly = whatsapp && !(phone || email || address || hours || mapsHref || socials.length);

  return (
    <StorePage>
      <div className="space-y-6 sm:space-y-8">
        {/* Banner superior de contacto */}
        <section className="rounded-3xl store-hero-banner text-white p-6 sm:p-9 lg:p-10 relative overflow-hidden shadow-[0_14px_38px_rgba(12,70,81,0.2)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-store-primary/15 blur-3xl"
          />
          <div className="relative z-10 max-w-2xl space-y-3">
            <p className="inline-flex items-center border-l-[3px] border-store-primary pl-2.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-store-primary w-fit leading-tight">
              Atención al cliente
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              Contáctanos
            </h1>
            <p className="text-[15px] sm:text-base text-white/85 leading-relaxed">
              ¿Tienes dudas sobre un producto, colores, precios o entregas?
              Escríbenos y el equipo de {settings.storeName} te responde rápido.
            </p>
          </div>
        </section>

        <div className={`grid grid-cols-1 gap-5 sm:gap-6 items-start ${
          whatsappOnly ? "mx-auto w-full max-w-2xl" : "md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-12"
        }`}>
          {/* Canales directos */}
          <div className={whatsappOnly ? "hidden" : "lg:col-span-5 space-y-3"}>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-store-muted px-1">
              Canales de atención
            </h2>

            {phone && (
              <a
                href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                className="group rounded-3xl bg-white border border-store-border/80 p-4 sm:p-5 flex items-center gap-4 shadow-[0_2px_10px_rgba(12,70,81,0.04)] hover:border-store-ink/30 transition-all"
              >
                <span className="size-11 rounded-2xl bg-store-primary-tint text-store-ink flex items-center justify-center shrink-0">
                  <Phone className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-store-muted">
                    Teléfono
                  </p>
                  <p className="text-[15px] sm:text-base font-extrabold text-store-ink wrap-anywhere group-hover:text-store-ink-soft">
                    {phone}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-store-muted group-hover:text-store-ink shrink-0" />
              </a>
            )}

            {email && (
              <a
                href={`mailto:${email}`}
                className="group rounded-3xl bg-white border border-store-border/80 p-4 sm:p-5 flex items-center gap-4 shadow-[0_2px_10px_rgba(12,70,81,0.04)] hover:border-store-ink/30 transition-all"
              >
                <span className="size-11 rounded-2xl bg-store-primary-tint text-store-ink flex items-center justify-center shrink-0">
                  <Mail className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-store-muted">
                    Correo electrónico
                  </p>
                  <p className="text-[15px] sm:text-base font-extrabold text-store-ink wrap-anywhere group-hover:text-store-ink-soft">
                    {email}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-store-muted group-hover:text-store-ink shrink-0" />
              </a>
            )}

            {hours && (
              <div className="rounded-3xl bg-white border border-store-border/80 p-4 sm:p-5 flex items-start gap-4 shadow-[0_2px_10px_rgba(12,70,81,0.04)]">
                <span className="size-11 rounded-2xl bg-store-primary-tint text-store-ink flex items-center justify-center shrink-0">
                  <Clock className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-store-muted">
                    Horario de atención
                  </p>
                  <p className="text-[15px] sm:text-base font-bold text-store-ink mt-0.5 leading-snug">
                    {hours}
                  </p>
                </div>
              </div>
            )}

            {(address || mapsHref) && (
              <div className="rounded-3xl bg-white border border-store-border/80 p-4 sm:p-5 flex items-start gap-4 shadow-[0_2px_10px_rgba(12,70,81,0.04)]">
                <span className="size-11 rounded-2xl bg-store-primary-tint text-store-ink flex items-center justify-center shrink-0">
                  <MapPin className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-store-muted">
                      Dirección de tienda
                    </p>
                    {address ? (
                      <address className="not-italic text-[15px] sm:text-base font-bold text-store-ink mt-0.5 leading-snug wrap-anywhere">
                        {address}
                      </address>
                    ) : (
                      <p className="text-[15px] sm:text-base font-bold text-store-ink mt-0.5">
                        Ubicación en mapa
                      </p>
                    )}
                  </div>
                  {mapsHref && (
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center gap-1.5 text-sm font-extrabold text-store-ink hover:text-store-ink-soft underline underline-offset-4"
                    >
                      <span>Cómo llegar en Google Maps</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {socials.length > 0 && (
              <div className="rounded-3xl bg-white border border-store-border/80 p-4 sm:p-5 flex items-start gap-4 shadow-[0_2px_10px_rgba(12,70,81,0.04)]">
                <span className="size-11 rounded-2xl bg-store-primary-tint text-store-ink flex items-center justify-center shrink-0">
                  <Share2 className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-xs sm:text-sm font-medium text-store-muted">
                    Redes sociales
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {socials.map((s) => (
                      <a
                        key={s.key}
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-9 pointer-coarse:min-h-11 items-center gap-1.5 rounded-xl bg-store-surface hover:bg-store-ink hover:text-white px-3 py-1.5 text-sm font-bold text-store-ink transition-colors"
                      >
                        <span>
                          {s.platform}: {s.handle}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {!whatsapp &&
              !phone &&
              !email &&
              !address &&
              !hours &&
              !mapsHref &&
              socials.length === 0 && (
                <div className="rounded-3xl bg-white border border-store-border/80 p-6 text-[15px] text-store-muted leading-relaxed">
                  La tienda aún no ha publicado sus datos de contacto.
                </div>
              )}
          </div>

          {/* Tarjeta de consulta rápida por WhatsApp */}
          <div className={whatsappOnly ? "min-w-0" : "min-w-0 lg:col-span-7"}>
            {whatsapp ? (
              <section className="rounded-3xl bg-white border border-store-border/80 p-5 sm:p-7 space-y-5 shadow-[0_4px_20px_rgba(12,70,81,0.05)]">
                <div className="flex items-start gap-3">
                  <span className="size-11 rounded-2xl bg-store-primary text-store-on-primary flex items-center justify-center shrink-0">
                    <MessageCircle className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-store-ink">
                      Consultar por WhatsApp
                    </h2>
                    <p className="text-sm text-store-muted mt-0.5 leading-snug">
                      Elige un tema rápido o escribe tu consulta personalizada.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {QUICK_TOPICS.map((topic) => (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => setMessage(topic)}
                      className={`min-h-9 pointer-coarse:min-h-11 rounded-full px-3.5 py-1.5 text-sm font-semibold border transition-colors cursor-pointer ${
                        message === topic
                          ? "bg-store-ink border-store-ink text-white"
                          : "bg-store-surface/80 border-store-border/80 text-store-ink hover:bg-store-surface"
                      }`}
                    >
                      {topic}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="consulta"
                    className="block text-sm font-bold text-store-ink"
                  >
                    Tu mensaje
                  </label>
                  <textarea
                    id="consulta"
                    value={message}
                    maxLength={1500}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`Hola ${settings.storeName}, me gustaría consultar sobre...`}
                    rows={4}
                    className="w-full rounded-2xl border border-store-border bg-store-surface/60 focus:bg-white focus:border-store-ink focus:outline-hidden p-3.5 text-base sm:text-sm pointer-coarse:text-base text-store-ink placeholder:text-store-muted transition-colors"
                  />
                </div>

                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                  <p className="text-sm text-store-muted">
                    Podrás revisar y enviar el mensaje al abrir WhatsApp.
                  </p>
                  <a
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-store-primary hover:bg-store-primary-hover text-store-on-primary px-6 h-12 text-sm font-extrabold shadow-xs transition-transform active:scale-95 shrink-0"
                    target="_blank"
                    rel="noopener noreferrer"
                    href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(
                      message.trim() || `Hola ${settings.storeName}, quiero hacer una consulta.`,
                    )}`}
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Abrir WhatsApp</span>
                    <ArrowRight className="h-4 w-4" />
                  </a>
                </div>
              </section>
            ) : (
              <section className="rounded-3xl bg-white border border-store-border/80 p-6 sm:p-8 space-y-4 shadow-[0_4px_20px_rgba(12,70,81,0.05)]">
                <h2 className="text-xl font-extrabold text-store-ink">
                  Explora nuestro catálogo
                </h2>
                <p className="text-[15px] sm:text-base text-store-muted leading-relaxed">
                  Mientras habilitamos el canal directo de mensajería, puedes
                  revisar todos los productos y precios disponibles en línea.
                </p>
                <Link className="store-button" href="/catalogo">
                  <span>Ver catálogo completo</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </section>
            )}
          </div>
        </div>
      </div>
    </StorePage>
  );
}
