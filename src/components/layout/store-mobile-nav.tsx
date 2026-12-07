"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Home, Compass, Heart, ShoppingBag, Mail } from "lucide-react";
import { useCart } from "@/context/cart-context";

function StoreMobileNavContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { cartCount, favorites } = useCart();

  const isFavs =
    pathname === "/deseos" ||
    (pathname === "/catalogo" && searchParams.get("favs") === "true");
  const isHome = pathname === "/";
  const isCatalog = pathname.startsWith("/catalogo") && !isFavs;
  const isCart = pathname === "/carrito";
  const isContact = pathname === "/contacto";

  const items = [
    { href: "/", label: "Inicio", active: isHome, icon: Home, badge: 0, dot: false },
    {
      href: "/catalogo",
      label: "Catálogo",
      active: isCatalog,
      icon: Compass,
      badge: 0,
      dot: false,
    },
    {
      href: "/carrito",
      label: "Carrito",
      active: isCart,
      icon: ShoppingBag,
      badge: cartCount,
      dot: false,
    },
    {
      href: "/deseos",
      label: "Deseos",
      active: isFavs,
      icon: Heart,
      badge: 0,
      dot: favorites.length > 0,
    },
    {
      href: "/contacto",
      label: "Contacto",
      active: isContact,
      icon: Mail,
      badge: 0,
      dot: false,
    },
  ];

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 pointer-events-none px-3 pb-[calc(0.65rem+env(safe-area-inset-bottom))] pt-2 font-store">
      <nav
        aria-label="Navegación móvil"
        className="pointer-events-auto mx-auto max-w-md rounded-full bg-white/95 backdrop-blur-xl border border-store-border/90 shadow-[0_10px_32px_rgba(15,23,42,0.16)] px-1.5 min-[360px]:px-2 py-1.5 flex items-center justify-between min-[360px]:gap-1"
      >
        {items.map((item) => {
          const Icon = item.icon;
          if (item.active) {
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current="page"
                className="bg-store-ink text-white rounded-full px-2.5 min-[360px]:px-3.5 h-11 inline-flex items-center gap-1.5 text-xs font-bold shadow-xs transition-all shrink-0"
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="h-4 w-4 stroke-[2.2] text-store-primary" />
                  {item.badge > 0 && (
                    <span className="absolute -left-1 -top-2.5 min-[360px]:static min-[360px]:ml-1 inline-flex items-center justify-center bg-store-primary text-store-on-primary text-[9px] font-extrabold h-4 min-w-4 px-1 rounded-full tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className="size-11 shrink-0 rounded-full text-store-muted hover:text-store-text hover:bg-store-surface flex items-center justify-center relative transition-colors active:scale-95"
            >
              <Icon className="h-5 w-5 stroke-[1.85]" />
              {item.badge > 0 && (
                <span className="absolute top-1.5 right-1 bg-store-primary text-store-on-primary text-[9px] font-extrabold h-4 min-w-4 px-1 rounded-full flex items-center justify-center tabular-nums ring-2 ring-white">
                  {item.badge}
                </span>
              )}
              {item.dot && (
                <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-store-ink ring-2 ring-white" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function StoreMobileNav() {
  return (
    <Suspense fallback={null}>
      <StoreMobileNavContent />
    </Suspense>
  );
}
