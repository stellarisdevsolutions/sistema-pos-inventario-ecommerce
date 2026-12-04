"use client";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, X, Plus, Minus, Trash2 } from "lucide-react";
import { useCart } from "@/context/cart-context";
import { useStoreSettings } from "@/context/store-settings-context";
import { formatCurrency } from "@/lib/currency";
import { normalizeWhatsappNumber } from "@/lib/phone";

export function StoreCartSheet() {
  const { isCartOpen, setIsCartOpen, cartCount } = useCart();
  return (
    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="store-cart-sheet data-[side=right]:h-dvh data-[side=right]:!w-[85vw] data-[side=right]:!max-w-[420px] rounded-l-3xl sm:rounded-none p-0 gap-0 flex flex-col bg-store-bg border-l border-store-border font-store overflow-hidden"
      >
        <SheetHeader className="shrink-0 px-4 sm:px-5 py-2.5 border-b border-store-border flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <SheetTitle className="text-base font-bold tracking-[-0.02em] text-store-text">
              Tu bolsa
            </SheetTitle>
            <span className="bg-store-surface px-2.5 py-0.5 rounded-full text-xs font-semibold text-store-muted tabular-nums">
              {cartCount} {cartCount === 1 ? "artículo" : "artículos"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Cerrar carrito"
            className="size-11 shrink-0 rounded-full text-store-muted hover:text-store-text hover:bg-store-surface flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </SheetHeader>

        <CartContents variant="sheet" />
        <div className="shrink-0 border-t border-store-border bg-store-surface/50 px-4 sm:px-5 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] text-center">
          <Link
            href="/carrito"
            onClick={() => setIsCartOpen(false)}
            className="store-text-action text-sm min-h-11"
          >
            Ver carrito completo →
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function CartContents({
  variant = "sheet",
}: {
  variant?: "sheet" | "page";
}) {
  const { settings } = useStoreSettings();
  const whatsappNumber = normalizeWhatsappNumber(settings.storeWhatsapp);
  const {
    cart,
    cartCount,
    subtotal,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const imageSizeClass =
    variant === "page" ? "size-24 sm:size-28" : "size-20 sm:size-24";

  return (
    <>
      <div className="store-cart-items min-h-0 flex-1 overflow-y-auto px-4 sm:px-5 divide-y divide-store-border">
        {cart.length === 0 ? (
          <div className="py-16 text-center text-store-muted space-y-2.5">
            <ShoppingBag className="h-10 w-10 mx-auto stroke-[1.25] opacity-40" />
            <p className="text-base font-semibold text-store-text">
              Tu bolsa está vacía
            </p>
            <p className="text-sm max-w-[260px] mx-auto leading-relaxed">
              <Link
                href="/catalogo"
                onClick={() => setIsCartOpen(false)}
                className="store-text-action text-sm"
              >
                Explorar el catálogo →
              </Link>
            </p>
          </div>
        ) : (
          cart.map((item) => {
            const atMaxStock =
              item.maxStock !== undefined && item.quantity >= item.maxStock;
            return (
              <div
                key={item.id}
                className="py-4 flex items-start gap-3 sm:gap-4"
              >
                <div
                  className={`relative ${imageSizeClass} rounded-2xl overflow-hidden bg-store-surface border border-store-border/60 shrink-0`}
                >
                  <Image
                    fill
                    unoptimized
                    src={item.image}
                    alt={item.name}
                    className="object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h5 className="min-w-0 [overflow-wrap:anywhere] font-semibold text-[15px] sm:text-base text-store-text leading-snug">
                      {item.name}
                    </h5>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Eliminar ${item.name}`}
                      className="grid size-11 -mt-2 -mr-2 shrink-0 place-items-center text-store-muted hover:text-store-text hover:bg-store-surface rounded-full transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {(item.selectedVariant || item.selectedColor) && (
                    <p className="text-sm text-store-muted [overflow-wrap:anywhere]">
                      {[item.selectedVariant, item.selectedColor]
                        .filter(Boolean)
                        .join(" / ")}
                    </p>
                  )}

                  <div className="pt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                    <div className="inline-flex shrink-0 items-center rounded-full border border-store-border bg-store-surface/80">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label={`Disminuir cantidad de ${item.name}`}
                        className="size-11 rounded-full flex items-center justify-center hover:bg-store-bg text-store-text transition-colors cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="text-sm font-semibold w-7 text-center tabular-nums text-store-text">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={atMaxStock}
                        onClick={() => updateQuantity(item.id, 1)}
                        aria-label={`Aumentar cantidad de ${item.name}`}
                        className={`size-11 rounded-full flex items-center justify-center transition-colors ${
                          atMaxStock
                            ? "text-store-muted/40 cursor-not-allowed"
                            : "hover:bg-store-bg text-store-text cursor-pointer"
                        }`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="ml-auto text-base font-bold text-store-text tabular-nums">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {cart.length > 0 && (
        <div className="shrink-0 p-4 sm:p-5 border-t border-store-border bg-store-bg space-y-4">
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap justify-between gap-x-3 text-store-muted">
              <span>
                Productos ({cartCount}{" "}
                {cartCount === 1 ? "artículo" : "artículos"})
              </span>
              <span className="font-semibold text-store-text tabular-nums">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 text-lg font-extrabold text-store-text pt-2.5 border-t border-store-border">
              <span>Total estimado</span>
              <span className="tabular-nums">{formatCurrency(subtotal)}</span>
            </div>
          </div>

          {whatsappNumber ? (
            <a
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                `¡Hola ${settings.storeName}! Quisiera consultar este pedido por un total de ${formatCurrency(
                  subtotal,
                )} con ${cartCount} productos:\n` +
                  cart
                    .map(
                      (i) =>
                        `- ${i.quantity}x ${i.name} (${formatCurrency(i.price)})`,
                    )
                    .join("\n"),
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-12 px-4 py-2.5 rounded-xl bg-store-whatsapp hover:bg-store-whatsapp-hover text-white text-center text-sm sm:text-base font-bold flex items-center justify-center transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
            >
              Revisar pedido en WhatsApp
            </a>
          ) : (
            <Link className="store-text-action text-sm" href="/contacto">
              Consultar con la tienda →
            </Link>
          )}
        </div>
      )}
    </>
  );
}
