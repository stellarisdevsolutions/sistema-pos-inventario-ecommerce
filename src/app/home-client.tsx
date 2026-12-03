"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ChevronRight,
  Headphones,
  LayoutGrid,
  MessageCircle,
  ShieldCheck,
  Truck,
} from "lucide-react";
import type { StoreCategory, StoreProduct } from "@/app/actions/store";
import { StorePage } from "@/components/store/store-page";
import { StoreProductCard } from "@/components/store/product-card";
import { useStoreSettings } from "@/context/store-settings-context";
import { formatCurrency } from "@/lib/currency";
import { normalizeWhatsappNumber } from "@/lib/phone";
import { STORE_FREE_SHIPPING_MIN_BS } from "@/lib/store-config";

export function HomeClient({
  products,
  categories,
}: {
  products: StoreProduct[];
  categories: StoreCategory[];
}) {
  const { settings } = useStoreSettings();
  const whatsappNumber = normalizeWhatsappNumber(settings.storeWhatsapp);
  const [selectedTab, setSelectedTab] = useState<string>("todos");

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.count > 0),
    [categories],
  );

  // Resolver imagen representativa por categoría usando imagen propia o primer producto
  const categoryItems = useMemo(() => {
    return visibleCategories.map((cat) => {
      const sampleProduct = products.find(
        (p) => p.category?.slug === cat.slug || p.category?.id === cat.id,
      );
      return {
        ...cat,
        thumb: cat.imageUrl || sampleProduct?.imageUrl || "/product-placeholder.svg",
      };
    });
  }, [visibleCategories, products]);

  // Productos filtrados por pestaña rápida
  const tabProducts = useMemo(() => {
    if (selectedTab === "todos") return products;
    return products.filter(
      (p) =>
        p.category?.slug === selectedTab ||
        p.category?.name.toLowerCase() === selectedTab.toLowerCase(),
    );
  }, [products, selectedTab]);

  return (
    <StorePage>
      <div className="space-y-6 sm:space-y-8 md:space-y-10">
        {/* 1. Hero de 2 columnas: Categorías + Banner de Bienvenida */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-stretch">
          {/* Columna 1: Categorías (60% tarjeta blanca + 30% estructura petróleo) */}
          <aside className="order-2 lg:order-1 lg:col-span-3 rounded-3xl bg-white border border-store-border/80 shadow-[0_4px_20px_rgba(12,70,81,0.06)] flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 lg:px-4 lg:py-3.5 border-b border-store-border/70 flex items-center justify-between bg-store-surface/60">
              <div className="flex items-center gap-2">
                <LayoutGrid className="h-4 w-4 text-store-ink" />
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-store-ink">
                  Categorías
                </h2>
              </div>
              <Link
                href="/catalogo"
                className="text-xs font-bold text-store-ink-soft hover:underline"
              >
                Ver todas
              </Link>
            </div>

            {categoryItems.length > 0 ? (
              <>
                {/* Móvil: icono cuadrado 1:1 full-bleed + nombre debajo */}
                <div className="flex lg:hidden items-start gap-3 overflow-x-auto no-scrollbar px-3.5 py-3">
                  {categoryItems.map((c) => (
                    <Link
                      key={c.id}
                      href={`/catalogo?cat=${encodeURIComponent(c.slug)}`}
                      className="w-[82px] shrink-0 flex flex-col items-center gap-1.5 text-center active:scale-95 transition-transform"
                    >
                      <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-store-surface border border-store-border/60 shadow-2xs">
                        <Image
                          src={c.thumb}
                          alt={c.name}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                      <span className="w-full text-xs font-bold text-store-ink leading-tight line-clamp-2">
                        {c.name}
                      </span>
                    </Link>
                  ))}
                </div>

                {/* Desktop: lista vertical de categorías */}
                <nav
                  aria-label="Categorías destacadas"
                  className="hidden lg:flex flex-col flex-1 divide-y divide-store-border/50"
                >
                  {categoryItems.slice(0, 7).map((c) => (
                    <Link
                      key={c.id}
                      href={`/catalogo?cat=${encodeURIComponent(c.slug)}`}
                      className="group px-4 py-2.5 flex items-center gap-3 hover:bg-store-surface/80 transition-colors"
                    >
                      <div className="relative size-8 rounded-lg bg-store-surface shrink-0 overflow-hidden">
                        <Image
                          src={c.thumb}
                          alt={c.name}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                      <span className="flex-1 min-w-0 text-xs font-semibold text-store-ink truncate group-hover:text-store-ink-soft transition-colors">
                        {c.name}
                      </span>
                      <span className="text-[11px] font-semibold text-store-muted tabular-nums">
                        {c.count}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-store-muted group-hover:text-store-ink transition-colors shrink-0" />
                    </Link>
                  ))}
                  <Link
                    href="/catalogo"
                    className="mt-auto px-4 py-3 text-xs font-bold text-store-ink hover:bg-store-surface/60 flex items-center justify-between transition-colors"
                  >
                    <span>Ver todo el catálogo</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </nav>
              </>
            ) : (
              <div className="p-6 text-center text-xs text-store-muted flex-1 flex items-center justify-center">
                Sin categorías activas
              </div>
            )}
          </aside>

          {/* Columna 2: Banner de Bienvenida con imagen siempre a la derecha */}
          <div className="order-1 lg:order-2 lg:col-span-9 flex">
            <div className="w-full min-h-[184px] sm:min-h-0 rounded-3xl store-hero-banner text-white relative overflow-hidden shadow-[0_4px_14px_rgba(12,70,81,0.09)] flex items-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 sm:h-96 sm:w-96 rounded-full bg-store-primary/15 blur-3xl"
              />

              {/* Móvil: imagen continua a ancho completo (sin costura) encuadrada a la derecha */}
              <div
                aria-hidden="true"
                className="sm:hidden pointer-events-none absolute inset-0"
              >
                <Image
                  src="/store-hero-banner.png"
                  alt=""
                  fill
                  unoptimized
                  priority
                  className="object-cover object-[90%_center]"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#072e36]/85 via-[#072e36]/40 via-55% to-transparent" />
              </div>

              <div className="relative z-10 w-full sm:grid sm:grid-cols-12 items-center">
                <div className="max-w-[60%] sm:max-w-none sm:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-center gap-2.5 sm:gap-4 lg:gap-5">
                  <p className="inline-flex items-center border-l-[3px] border-store-primary pl-2.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-store-primary w-fit leading-tight">
                    Tienda oficial
                  </p>

                  <h1 className="text-[1.4rem] sm:text-3xl lg:text-[2.75rem] font-extrabold tracking-tight leading-[1.08] text-white wrap-anywhere">
                    Bienvenido a {settings.storeName}
                  </h1>

                  <p className="text-sm sm:text-base text-white/85 max-w-md leading-snug sm:leading-relaxed">
                    Tecnología, audio y accesorios seleccionados con stock real
                    y atención rápida.
                  </p>

                  <div className="hidden sm:flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href="/catalogo"
                      className="inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-full bg-store-primary hover:bg-store-primary-hover text-store-on-primary px-6 py-2 text-sm font-extrabold shadow-md transition-transform active:scale-95"
                    >
                      <span>Explorar catálogo</span>
                      <ArrowRight className="size-4 shrink-0" />
                    </Link>

                    <Link
                      href="/contacto"
                      className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-5 min-h-11 text-sm font-bold text-white transition-colors"
                    >
                      Contáctanos
                    </Link>
                  </div>
                </div>

                <div className="hidden sm:flex sm:col-span-5 relative items-center justify-center py-8 pr-8 pl-2">
                  <div className="relative aspect-[4/3] md:aspect-auto w-full sm:h-60 lg:h-72 max-w-[340px] rounded-3xl overflow-hidden border border-white/15 shadow-md bg-[#072e36]">
                    <Image
                      src="/store-hero-banner.png"
                      alt={settings.storeName}
                      fill
                      unoptimized
                      priority
                      className="object-cover object-[72%_center]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Tira de Confianza / Beneficios reales de tienda */}
        <section
          aria-label="Beneficios de la tienda"
          className="-mx-4 px-4 sm:mx-0 sm:px-0 flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-3 overflow-x-auto no-scrollbar pb-1 sm:pb-0"
        >
          {[
            {
              icon: Truck,
              title: "Envío gratis",
              sub: `Desde ${formatCurrency(STORE_FREE_SHIPPING_MIN_BS)}`,
            },
            {
              icon: ShieldCheck,
              title: "Stock verificado",
              sub: "Disponibilidad real",
            },
            {
              icon: MessageCircle,
              title: "Pedido por WhatsApp",
              sub: "Confirmación rápida",
            },
            {
              icon: Headphones,
              title: "Atención directa",
              sub: "Asesoría en tu compra",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="shrink-0 w-56 sm:w-auto rounded-2xl bg-white border border-store-border/80 px-4 py-3 flex items-center gap-3 shadow-[0_2px_8px_rgba(12,70,81,0.04)]"
              >
                <span className="size-10 rounded-xl bg-store-primary-tint text-store-ink flex items-center justify-center shrink-0">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-store-ink truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-store-muted truncate">
                    {item.sub}
                  </p>
                </div>
              </div>
            );
          })}
        </section>

        {/* 3. Catálogo en tienda con pestañas rápidas de categoría */}
        <section className="space-y-4 sm:space-y-5">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-store-ink">
                Productos <span className="text-store-ink-soft">en tienda</span>
              </h2>
              <Link
                className="xl:hidden store-text-action text-sm shrink-0"
                href="/catalogo"
              >
                Ver todo →
              </Link>
            </div>

            <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex min-w-0 items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
              <button
                type="button"
                onClick={() => setSelectedTab("todos")}
                className={`min-h-9 pointer-coarse:min-h-11 rounded-full px-3.5 py-1.5 text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  selectedTab === "todos"
                    ? "bg-store-ink text-white shadow-xs"
                    : "bg-white border border-store-border text-store-ink hover:bg-store-surface"
                }`}
              >
                Todos
              </button>
              {visibleCategories.slice(0, 5).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedTab(cat.slug)}
                  className={`min-h-9 pointer-coarse:min-h-11 rounded-full px-3.5 py-1.5 text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    selectedTab === cat.slug
                      ? "bg-store-ink text-white shadow-xs"
                      : "bg-white border border-store-border text-store-ink hover:bg-store-surface"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {tabProducts.length > 0 ? (
            <>
              <div className="store-grid">
                {tabProducts.slice(0, 8).map((p) => (
                  <StoreProductCard product={p} key={p.id} />
                ))}
              </div>
              {products.length > 0 && (
                <div className="pt-2 text-center">
                  <Link
                    href={
                      selectedTab === "todos"
                        ? "/catalogo"
                        : `/catalogo?cat=${encodeURIComponent(selectedTab)}`
                    }
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto rounded-full bg-white border border-store-border hover:border-store-ink/40 px-7 h-11 text-sm font-bold text-store-ink shadow-2xs transition-all"
                  >
                    <span>Ver todo el catálogo ({products.length})</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-3xl bg-white border border-store-border/80 p-10 text-center text-base text-store-muted">
              No hay productos disponibles en esta categoría por ahora.
            </div>
          )}
        </section>

        {/* 4. Banner Dual Inferior */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 rounded-3xl store-promo-banner text-white p-6 lg:p-8 flex flex-col xl:flex-row xl:items-center justify-between gap-5 shadow-md">
            <div className="space-y-2 max-w-md">
              <p className="inline-flex items-center border-l-[3px] border-store-primary pl-2.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-store-primary w-fit leading-tight">
                Catálogo completo
              </p>
              <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                Encuentra todo lo que necesitas en un solo lugar
              </h3>
              <p className="text-[15px] sm:text-base text-white/85 leading-relaxed">
                Filtra por categoría, marca y precio con disponibilidad
                actualizada en tienda.
              </p>
            </div>
            <Link
              href="/catalogo"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-white hover:bg-white/90 text-store-ink px-6 h-11 text-sm font-extrabold shrink-0 sm:self-start xl:self-auto shadow-xs transition-transform active:scale-95"
            >
              <span>Ir al catálogo</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="md:col-span-5 rounded-3xl bg-store-ink-deep text-white p-6 sm:p-8 flex flex-col justify-between gap-4 shadow-md">
            <div className="space-y-2">
              <h3 className="text-lg sm:text-xl font-extrabold tracking-tight">
                ¿Tienes dudas sobre un producto?
              </h3>
              <p className="text-[15px] sm:text-base text-white/80 leading-relaxed">
                Escríbenos directamente y te ayudamos a verificar disponibilidad y
                opciones.
              </p>
            </div>
            {whatsappNumber ? (
              <a
                href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                  `¡Hola ${settings.storeName}! Quisiera hacer una consulta sobre un producto del catálogo.`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-store-primary hover:bg-store-primary-hover text-store-on-primary px-5 h-11 text-sm font-extrabold transition-colors w-full sm:w-fit"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Consultar por WhatsApp</span>
              </a>
            ) : (
              <Link
                href="/contacto"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-store-primary hover:bg-store-primary-hover text-store-on-primary px-5 h-11 text-sm font-extrabold transition-colors w-full sm:w-fit"
              >
                <span>Ir a contacto</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>
      </div>
    </StorePage>
  );
}
