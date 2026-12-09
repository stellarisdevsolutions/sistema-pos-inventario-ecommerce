"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Search, ShoppingBag, X } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import { useCart } from "@/context/cart-context";
import { useStoreSettings } from "@/context/store-settings-context";
import type { StoreCategory } from "@/app/actions/store";

const NAV_LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/catalogo", label: "Catálogo" },
  { href: "/nosotros", label: "Nosotros" },
  { href: "/contacto", label: "Contacto" },
];

export function StoreHeader(
  _props: { categories?: StoreCategory[]; activeCategory?: string } = {},
) {
  void _props;
  const pathname = usePathname();
  const { cartCount, favorites, setIsCartOpen } = useCart();
  const { settings } = useStoreSettings();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const isCatalogPage = pathname === "/catalogo";
  const showMobileSearch = mobileSearchOpen && !isCatalogPage;

  function handleMobileSearchClick() {
    if (isCatalogPage) {
      setMobileSearchOpen(false);
      const input = document.getElementById(
        "catalog-mobile-search",
      ) as HTMLInputElement | null;
      if (input) {
        input.scrollIntoView({ behavior: "smooth", block: "center" });
        input.focus({ preventScroll: true });
      }
      return;
    }

    setMobileSearchOpen((prev) => !prev);
  }

  return (
    <header className="sticky top-0 z-40 bg-store-ink-soft text-white shadow-sm">
      <div className="store-width h-14 md:h-[68px] flex items-center justify-between gap-2 sm:gap-3">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2 sm:gap-2.5 group"
        >
          <span
            className={`size-8 md:size-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs transition-transform group-hover:scale-105 overflow-hidden ${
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
          <span className="store-wordmark truncate max-w-64 text-white">
            {settings.storeName}
          </span>
        </Link>

        {/* Buscador píldora blanca en desktop */}
        <form
          action="/catalogo"
          role="search"
          className="hidden md:flex min-w-0 flex-1 max-w-xl mx-2 lg:mx-8 h-11 rounded-full bg-white pl-4 pr-1.5 items-center shadow-xs focus-within:ring-2 focus-within:ring-store-primary/70"
        >
          <input
            name="q"
            type="search"
            aria-label="Buscar productos"
            placeholder="Buscar productos o marcas..."
            className="min-w-0 flex-1 bg-transparent text-xs lg:text-sm text-store-text placeholder:text-store-muted focus:outline-hidden pr-2"
          />
          <button
            type="submit"
            aria-label="Buscar"
            className="bg-store-primary hover:bg-store-primary-hover text-store-on-primary h-8 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-extrabold shrink-0 transition-colors cursor-pointer"
          >
            <Search size={14} />
            <span className="hidden lg:inline">Buscar</span>
          </button>
        </form>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleMobileSearchClick}
            aria-label={showMobileSearch ? "Cerrar búsqueda" : "Buscar productos"}
            aria-expanded={showMobileSearch}
            className="md:hidden size-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            {showMobileSearch ? <X size={18} /> : <Search size={18} />}
          </button>

          <Link
            href="/deseos"
            aria-label={`Lista de deseos, ${favorites.length} guardados`}
            className="hidden sm:flex size-11 rounded-full bg-white/15 hover:bg-white/25 text-white relative items-center justify-center transition-colors"
          >
            <Heart size={18} />
            {favorites.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-store-primary text-store-on-primary text-[10px] font-extrabold h-4 min-w-4 px-1 rounded-full flex items-center justify-center tabular-nums shadow-2xs">
                {favorites.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={`Abrir carrito, ${cartCount} artículos`}
            className="h-11 rounded-full bg-white hover:bg-white/95 text-store-text px-3 md:px-4 inline-flex items-center gap-2 text-xs font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <ShoppingBag size={16} className="text-store-ink" />
            <span className="hidden lg:inline">Carrito</span>
            <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded-full bg-store-primary text-store-on-primary text-[11px] font-extrabold tabular-nums">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {showMobileSearch && (
        <div className="md:hidden bg-store-ink-soft px-4 pb-3">
          <form
            action="/catalogo"
            role="search"
            className="flex min-h-13 items-center bg-white rounded-full pl-4 pr-1.5 gap-2 shadow-xs"
          >
            <Search size={16} className="text-store-muted shrink-0" />
            <input
              name="q"
              type="search"
              autoFocus
              aria-label="Buscar productos"
              placeholder="Buscar productos o marcas..."
              className="min-w-0 flex-1 bg-transparent text-[16px] text-store-text placeholder:text-store-muted focus:outline-hidden"
            />
            <button
              type="submit"
              className="rounded-full bg-store-primary hover:bg-store-primary-hover text-store-on-primary px-3.5 h-11 text-xs font-extrabold shrink-0 cursor-pointer"
            >
              Buscar
            </button>
          </form>
        </div>
      )}

      {/* Segunda barra con enlaces principales */}
      <div className="hidden md:block bg-store-ink border-t border-white/15">
        <div className="store-width h-11 flex items-center justify-center">
          <nav
            aria-label="Navegación principal"
            className="flex items-center justify-center gap-7 overflow-x-auto no-scrollbar text-xs"
          >
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative py-3 whitespace-nowrap font-semibold transition-colors ${
                    active ? "text-white" : "text-white/75 hover:text-white"
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-0.5 rounded-full bg-store-primary" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
