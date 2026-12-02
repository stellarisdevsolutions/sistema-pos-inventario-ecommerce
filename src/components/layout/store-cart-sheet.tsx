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
import { STORE_FREE_SHIPPING_MIN_BS } from "@/lib/store-config";

export function StoreCartSheet() {
  const { isCartOpen, setIsCartOpen, cartCount } = useCart();
  return (
    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="store-cart-sheet data-[side=right]:h-dvh data-[side=right]:w-full data-[side=right]:sm:max-w-[420px] p-0 gap-0 flex flex-col bg-store-bg border-l border-store-border font-store"
      >
        <SheetHeader className="shrink-0 px-4 sm:px-5 py-2.5 border-b border-store-border flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <SheetTitle className="text-base font-bold tracking-[-0.02em] text-store-ink">
              Tu bolsa
            </SheetTitle>
            <span className="bg-store-surface px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-store-muted tabular-nums">
              {cartCount} {cartCount === 1 ? "artículo" : "artículos"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Cerrar carrito"
            className="size-11 shrink-0 rounded-full text-store-muted hover:text-store-ink hover:bg-store-surface flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </SheetHeader>

        <CartContents />
        <div className="shrink-0 border-t border-store-border bg-store-surface/50 px-4 sm:px-5 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] text-center">
          <Link
            href="/carrito"
            onClick={() => setIsCartOpen(false)}
            className="store-text-action text-xs min-h-11"
          >
            Ver carrito completo →
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}

export function CartContents() {
  const { settings } = useStoreSettings();
  const whatsappNumber = settings.storeWhatsapp.replace(/\D/g, "");
  const {
    cart,
    cartCount,
    subtotal,
    deliveryFee,
    totalPrice,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const missingForFreeShipping = Math.max(
    0,
    STORE_FREE_SHIPPING_MIN_BS - subtotal,
  );
  const shippingProgress = Math.min(
    100,
    Math.round((subtotal / STORE_FREE_SHIPPING_MIN_BS) * 100),
  );

  return (
    <>
      {cart.length > 0 && (
        <div className="shrink-0 bg-store-surface px-4 sm:px-5 py-3 border-b border-store-border space-y-2">
          {missingForFreeShipping > 0 ? (
            <p className="text-xs text-store-ink">
              Agrega{" "}
              <span className="font-semibold tabular-nums">
                {formatCurrency(missingForFreeShipping)}
              </span>{" "}
              más para obtener envío gratis.
            </p>
          ) : (
            <p className="text-xs font-medium text-store-success">
              El envío estimado es gratuito.
            </p>
          )}
          <div className="h-1 w-full bg-store-border rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ease-out ${
                missingForFreeShipping === 0
                  ? "bg-store-success"
                  : "bg-store-primary"
              }`}
              style={{ width: `${shippingProgress}%` }}
            />
          </div>
        </div>
      )}

      <div className="store-cart-items min-h-0 flex-1 overflow-y-auto px-4 sm:px-5 divide-y divide-store-border">
        {cart.length === 0 ? (
          <div className="py-16 text-center text-store-muted space-y-2.5">
            <ShoppingBag className="h-10 w-10 mx-auto stroke-[1.25] opacity-40" />
            <p className="text-sm font-semibold text-store-ink">
              Tu bolsa está vacía
            </p>
            <p className="text-xs max-w-[240px] mx-auto leading-relaxed">
              <Link
                href="/catalogo"
                onClick={() => setIsCartOpen(false)}
                className="store-text-action"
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
              <div key={item.id} className="py-4 flex items-start gap-2.5 sm:gap-3.5">
                <div className="size-14 min-[390px]:size-20 rounded-xl bg-store-surface border border-store-border/60 p-2 flex items-center justify-center shrink-0">
                  <Image
                    width={80}
                    height={80}
                    unoptimized
                    src={item.image}
                    alt={item.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h5 className="min-w-0 [overflow-wrap:anywhere] font-semibold text-sm text-store-ink leading-snug">
                      {item.name}
                    </h5>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      aria-label={`Eliminar ${item.name}`}
                      className="grid size-11 -mt-2 -mr-2 shrink-0 place-items-center text-store-muted hover:text-store-ink hover:bg-store-surface rounded-full transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {(item.selectedVariant || item.selectedColor) && (
                    <p className="text-xs text-store-muted [overflow-wrap:anywhere]">
                      {[item.selectedVariant, item.selectedColor]
                        .filter(Boolean)
                        .join(" / ")}
                    </p>
                  )}

                  <div className="pt-1.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <div className="inline-flex shrink-0 items-center rounded-full border border-store-border bg-store-surface/80">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label={`Disminuir cantidad de ${item.name}`}
                        className="size-11 rounded-full flex items-center justify-center hover:bg-store-bg text-store-ink transition-colors cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-semibold w-6 text-center tabular-nums text-store-ink">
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
                            : "hover:bg-store-bg text-store-ink cursor-pointer"
                        }`}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <span className="ml-auto text-sm font-semibold text-store-ink tabular-nums">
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
          <div className="space-y-1.5 text-xs">
            <div className="flex flex-wrap justify-between gap-x-3 text-store-muted">
              <span>Subtotal</span>
              <span className="font-medium text-store-ink tabular-nums">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 text-store-muted">
              <span>Envío estimado</span>
              <span className="font-medium text-store-success tabular-nums">
                {deliveryFee === 0 ? "Gratis" : formatCurrency(deliveryFee)}
              </span>
            </div>
            <div className="flex flex-wrap justify-between gap-x-3 text-base font-semibold text-store-ink pt-2.5 border-t border-store-border">
              <span>Total estimado</span>
              <span className="tabular-nums">{formatCurrency(totalPrice)}</span>
            </div>
          </div>

          {whatsappNumber ? (
            <a
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                `¡Hola ${settings.storeName}! Quisiera consultar este pedido por un total estimado de ${formatCurrency(
                  totalPrice,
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
              className="w-full min-h-12 px-3 py-2 rounded-xl bg-store-primary hover:bg-store-primary-hover text-store-on-primary text-center text-sm font-bold flex items-center justify-center transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]"
            >
              Revisar pedido en WhatsApp
            </a>
          ) : (
            <Link className="store-text-action" href="/contacto">
              Consultar con la tienda →
            </Link>
          )}
        </div>
      )}
    </>
  );
}
