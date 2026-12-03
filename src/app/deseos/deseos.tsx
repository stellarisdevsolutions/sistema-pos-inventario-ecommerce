"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart, ShoppingCart } from "lucide-react";
import { useCart } from "@/context/cart-context";
import type { SavedOption } from "@/app/actions/store";
import { formatCurrency } from "@/lib/currency";

export function Deseos({ products }: { products: SavedOption[] }) {
  const { favorites, toggleFavorite, addToCart } = useCart();
  const byId = new Map(products.map((p) => [p.id, p]));

  const savedProducts = favorites
    .map((id) => byId.get(id))
    .filter((p): p is SavedOption => Boolean(p));
  const missingIds = favorites.filter((id) => !byId.has(id));

  if (favorites.length === 0) {
    return (
      <div className="rounded-3xl bg-white border border-store-border/80 p-8 sm:p-12 text-center shadow-[0_2px_12px_rgba(12,70,81,0.04)] max-w-xl mx-auto space-y-4">
        <span className="mx-auto size-14 rounded-2xl bg-store-primary-tint text-store-ink flex items-center justify-center">
          <Heart className="h-6 w-6" />
        </span>
        <div className="space-y-1.5">
          <h2 className="text-xl font-extrabold text-store-ink">
            Tu lista de deseos está vacía
          </h2>
          <p className="text-[15px] sm:text-base text-store-muted leading-relaxed">
            Guarda productos tocando el corazón en el catálogo para encontrarlos
            rápidamente aquí.
          </p>
        </div>
        <Link className="store-button text-sm font-extrabold" href="/catalogo">
          <span>Explorar el catálogo</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-store-muted tabular-nums">
          <span className="font-bold text-store-ink">{favorites.length}</span>{" "}
          {favorites.length === 1 ? "producto guardado" : "productos guardados"}
        </p>
        <Link href="/catalogo" className="store-text-action text-sm">
          Seguir explorando →
        </Link>
      </div>

      {savedProducts.length > 0 && (
        <div className="store-grid">
          {savedProducts.map((p) => {
            const href = `/producto/${p.slug}`;
            const available = p.stock > 0;
            const subtitle = p.variant || p.category?.name;
            const needsVariantSelection = Boolean(p.modelCode && !p.variant);

            return (
              <article
                key={p.id}
                className="group relative min-w-0 flex flex-col h-full rounded-[22px] sm:rounded-3xl bg-white border border-store-border/80 shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] transition-all duration-200 overflow-hidden"
              >
                <div className="relative aspect-square bg-store-surface overflow-hidden">
                  <Link href={href} className="block h-full w-full relative">
                    <Image
                      src={p.imageUrl}
                      alt={p.name}
                      fill
                      unoptimized
                      className={`object-cover transition-transform duration-300 ease-out group-hover:scale-[1.06] ${
                        !available ? "opacity-55" : ""
                      }`}
                    />
                  </Link>

                  {!available && (
                    <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-store-ink/90 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs">
                      Agotado
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label={`Quitar ${p.name} de deseos`}
                    aria-pressed
                    onClick={() => toggleFavorite(p.id)}
                    className="absolute right-2 top-2 grid size-11 sm:right-2.5 sm:top-2.5 sm:size-9 pointer-coarse:size-11 place-items-center rounded-full border shadow-xs transition-all hover:scale-105 active:scale-90 cursor-pointer bg-store-ink border-store-ink text-store-primary"
                  >
                    <Heart size={15} className="fill-current" />
                  </button>
                </div>

                <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <Link
                      href={href}
                      className="block wrap-anywhere text-sm sm:text-[15px] font-bold text-store-ink leading-snug line-clamp-2 group-hover:text-store-ink-soft transition-colors"
                    >
                      {p.name}
                    </Link>
                    {subtitle && (
                      <p className="text-xs font-medium text-store-muted truncate mt-1">
                        {subtitle}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <p className="text-base sm:text-lg font-extrabold text-store-ink tabular-nums leading-tight">
                      {formatCurrency(p.price)}
                    </p>

                    {!available ? (
                      <button
                        type="button"
                        disabled
                        className="min-h-10 w-full px-3 rounded-xl bg-store-surface text-store-muted opacity-75 text-sm font-bold flex items-center justify-center cursor-not-allowed"
                      >
                        Agotado
                      </button>
                    ) : needsVariantSelection ? (
                      <Link
                        href={href}
                        className="min-h-10 w-full px-3 pointer-coarse:min-h-11 rounded-xl bg-store-ink hover:bg-store-ink-soft text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <span>Ver opciones</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          addToCart({
                            id: p.id,
                            name: p.variant
                              ? `${p.name} — ${p.variant}`
                              : p.name,
                            price: p.price,
                            image: p.imageUrl,
                            selectedVariant: p.variant ?? undefined,
                            maxStock: p.stock,
                          })
                        }
                        className="min-h-10 w-full px-3 pointer-coarse:min-h-11 rounded-xl bg-store-ink hover:bg-store-ink-soft text-white text-sm font-bold flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer"
                      >
                        <ShoppingCart className="h-4 w-4 shrink-0" />
                        <span className="truncate">Añadir al carrito</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {missingIds.length > 0 && (
        <ul className="rounded-2xl bg-white border border-store-border/80 divide-y divide-store-border">
          {missingIds.map((id) => (
            <li
              key={id}
              className="px-4 py-3 flex items-center justify-between gap-3"
            >
              <span className="text-sm text-store-muted">
                Producto ya no disponible en el catálogo
              </span>
              <button
                type="button"
                className="store-text-action text-sm shrink-0 cursor-pointer"
                onClick={() => toggleFavorite(id)}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
