"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Heart, Plus, ShoppingCart } from "lucide-react";
import type { StoreProduct } from "@/app/actions/store";
import { useCart } from "@/context/cart-context";
import { formatCurrency } from "@/lib/currency";

export function StoreProductCard({ product }: { product: StoreProduct }) {
  const { isFavorite, toggleFavorite, addToCart } = useCart();
  const saved = isFavorite(product.id);
  const href = `/producto/${product.slug}`;
  const available = (product.totalStock ?? product.stock) > 0;
  const swatches = product.colorSwatches ?? [];
  const variantCount = product.variantCount ?? 0;
  const hasPriceRange =
    product.minPrice !== undefined &&
    product.maxPrice !== undefined &&
    product.minPrice !== product.maxPrice;

  const handleQuickAdd = () => {
    if (!available) return;
    addToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.imageUrl,
      maxStock: product.stock,
    });
  };

  return (
    <article className="group relative min-w-0 flex flex-col h-full rounded-[22px] sm:rounded-3xl bg-white border border-store-border/80 shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:shadow-[0_10px_28px_rgba(15,23,42,0.09)] hover:-translate-y-0.5 transition-all duration-200 overflow-hidden">
      <div className="relative aspect-square bg-store-surface overflow-hidden">
        <Link href={href} className="block h-full w-full relative">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            unoptimized
            className={`object-cover transition-transform duration-300 ease-out group-hover:scale-[1.06] ${
              !available ? "opacity-55" : ""
            }`}
          />
        </Link>

        {!available ? (
          <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-store-ink/90 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-bold text-white shadow-2xs">
            Agotado
          </span>
        ) : product.isFeatured ? (
          <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-store-primary px-2.5 py-0.5 text-[10px] font-extrabold text-store-on-primary shadow-2xs">
            Destacado
          </span>
        ) : null}

        {swatches.length > 0 ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 bottom-2.5 flex items-center gap-1 rounded-full bg-white/95 backdrop-blur-xs border border-store-border/75 px-1.5 py-1 shadow-2xs"
          >
            {swatches.slice(0, 4).map((sw) => (
              <span
                key={sw.hex}
                className="size-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: sw.hex }}
              />
            ))}
            {swatches.length > 4 && (
              <span className="text-[10px] font-bold text-store-muted pl-0.5 tabular-nums">
                +{swatches.length - 4}
              </span>
            )}
          </div>
        ) : (
          variantCount > 1 && (
            <span className="pointer-events-none absolute left-2.5 bottom-2.5 rounded-full bg-white/95 backdrop-blur-xs border border-store-border/75 px-2 py-0.5 text-[10px] font-bold text-store-ink shadow-2xs tabular-nums">
              {variantCount} opciones
            </span>
          )
        )}

        <button
          type="button"
          aria-label={saved ? "Quitar de deseos" : "Guardar en deseos"}
          aria-pressed={!!saved}
          onClick={() => toggleFavorite(product.id)}
          className={`absolute right-2 top-2 grid size-11 sm:right-2.5 sm:top-2.5 sm:size-9 pointer-coarse:size-11 place-items-center rounded-full border shadow-xs transition-all hover:scale-105 active:scale-90 cursor-pointer ${
            saved
              ? "bg-store-ink border-store-ink text-store-primary"
              : "bg-white/95 border-store-border/60 text-store-ink hover:text-store-ink-soft"
          }`}
        >
          <Heart size={15} className={saved ? "fill-current" : ""} />
        </button>
      </div>

      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <Link
            href={href}
            className="block wrap-anywhere text-[13px] sm:text-sm font-bold text-store-ink leading-snug line-clamp-2 group-hover:text-store-ink-soft transition-colors"
          >
            {product.name}
          </Link>
          {(product.category?.name || product.brand?.name) && (
            <p className="text-[11px] font-medium text-store-muted truncate mt-0.5">
              {product.category?.name ?? product.brand?.name}
            </p>
          )}
          {!available && (
            <p className="hidden sm:block text-[11px] font-semibold text-store-muted mt-1">
              Agotado
            </p>
          )}
        </div>

        {/* Móvil: precio izquierda + botón circular derecha */}
        <div className="sm:hidden flex flex-wrap items-center justify-between gap-x-1.5 gap-y-1 pt-1">
          <div className="min-w-0 max-w-full">
            {hasPriceRange && (
              <span className="block text-[10px] font-medium text-store-muted leading-none mb-0.5">
                Desde
              </span>
            )}
            <p className="text-sm font-extrabold text-store-ink tabular-nums leading-tight wrap-anywhere">
              {formatCurrency(product.minPrice ?? product.price)}
            </p>
          </div>

          {product.modelCode ? (
            <Link
              href={href}
              aria-label={`Ver opciones de ${product.name}`}
              className="ml-auto size-11 rounded-full bg-store-ink hover:bg-store-ink-soft text-white shadow-xs flex items-center justify-center shrink-0 transition-colors active:scale-90"
            >
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <button
              type="button"
              disabled={!available}
              onClick={handleQuickAdd}
              aria-label={
                available
                  ? `Agregar ${product.name} al carrito`
                  : `${product.name} agotado`
              }
              className={`ml-auto size-11 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-90 ${
                available
                  ? "bg-store-ink hover:bg-store-ink-soft text-white shadow-xs cursor-pointer"
                  : "bg-store-surface text-store-muted opacity-60 cursor-not-allowed"
              }`}
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Desktop: precio destacado + CTA ancho completo en verde petróleo */}
        <div className="hidden sm:flex flex-col gap-2.5 pt-1">
          <p className="text-lg font-extrabold text-store-ink tabular-nums leading-tight wrap-anywhere">
            {hasPriceRange && (
              <span className="text-[11px] font-medium text-store-muted mr-1">
                Desde
              </span>
            )}
            {formatCurrency(product.minPrice ?? product.price)}
          </p>

          {product.modelCode ? (
            <Link
              href={href}
              className="min-h-10 w-full px-2 pointer-coarse:min-h-11 rounded-xl bg-store-ink hover:bg-store-ink-soft text-white text-xs font-bold flex items-center justify-center gap-1.5 text-center transition-colors"
            >
              <span>Ver opciones</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <button
              type="button"
              disabled={!available}
              onClick={handleQuickAdd}
              className={`min-h-10 w-full px-2 pointer-coarse:min-h-11 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 text-center transition-all active:scale-[0.98] ${
                available
                  ? "bg-store-ink hover:bg-store-ink-soft text-white cursor-pointer"
                  : "bg-store-surface text-store-muted opacity-70 cursor-not-allowed"
              }`}
            >
              {available && <ShoppingCart className="h-3.5 w-3.5" />}
              <span>{available ? "Añadir al carrito" : "Agotado"}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
