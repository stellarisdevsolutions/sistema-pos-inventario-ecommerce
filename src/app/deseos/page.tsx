import { Suspense } from "react";
import { connection } from "next/server";
import { getSavedOptions } from "@/app/actions/store";
import { StorePage } from "@/components/store/store-page";
import { StorefrontGate } from "@/components/store/storefront-gate";
import { Deseos } from "./deseos";

async function SavedProducts() {
  await connection();
  const products = await getSavedOptions();
  return <Deseos products={products} />;
}

export default function DeseosPage() {
  return (
    <StorefrontGate>
      <StorePage>
        <div className="space-y-6 sm:space-y-8">
          {/* Banner superior editorial */}
          <section className="rounded-3xl store-hero-banner text-white p-6 sm:p-9 lg:p-10 relative overflow-hidden shadow-[0_6px_18px_rgba(15,23,42,0.12)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-store-primary/15 blur-3xl"
            />
            <div className="relative z-10 max-w-2xl space-y-2.5">
              <p className="inline-flex items-center border-l-[3px] border-store-primary pl-2.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.14em] text-store-primary w-fit leading-tight">
                Favoritos
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                Lista de deseos
              </h1>
              <p className="text-[15px] sm:text-base text-white/85 leading-relaxed">
                Guarda tus productos favoritos para compararlos y agregarlos al
                carrito cuando quieras.
              </p>
            </div>
          </section>

          <Suspense
            fallback={
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-3xl bg-white border border-store-border/60 p-3 space-y-2.5"
                  >
                    <div className="aspect-square rounded-2xl bg-store-surface animate-pulse" />
                    <div className="h-4 w-3/4 rounded bg-store-surface animate-pulse" />
                    <div className="h-5 w-1/3 rounded bg-store-surface animate-pulse" />
                    <div className="h-10 w-full rounded-xl bg-store-surface animate-pulse" />
                  </div>
                ))}
              </div>
            }
          >
            <SavedProducts />
          </Suspense>
        </div>
      </StorePage>
    </StorefrontGate>
  );
}
