import { Suspense } from "react";
import { connection } from "next/server";
import { getStoreProducts, getStoreCategories } from "@/app/actions/store";
import { getStoreSettings } from "@/lib/store-settings-server";
import { StorefrontDisabled } from "@/components/store/storefront-disabled";
import { CatalogoClient } from "./catalogo-client";

async function CatalogoDataLoader() {
  await connection();
  const settings = await getStoreSettings();
  if (!settings.enableStorefront) {
    return <StorefrontDisabled settings={settings} />;
  }

  const [products, categories] = await Promise.all([
    getStoreProducts(),
    getStoreCategories(),
  ]);

  return <CatalogoClient initialProducts={products} categories={categories} />;
}

export default function CatalogoPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-store-surface/65 font-store pb-24 md:pb-0">
          <div className="h-14 md:h-[68px] bg-store-ink-soft" />
          <div className="hidden md:block h-11 bg-store-ink" />
          <div className="h-32 md:h-28 bg-store-ink rounded-b-[28px] md:rounded-none" />
          <div className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-5 space-y-5">
            <div className="flex gap-2 overflow-hidden">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-9 w-24 shrink-0 rounded-full bg-white border border-store-border/60 animate-pulse"
                />
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-3xl bg-white border border-store-border/60 p-3 space-y-2.5"
                >
                  <div className="aspect-square rounded-2xl bg-store-surface animate-pulse" />
                  <div className="h-3.5 w-3/4 rounded bg-store-surface animate-pulse" />
                  <div className="h-4 w-1/3 rounded bg-store-surface animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        </div>
      }
    >
      <CatalogoDataLoader />
    </Suspense>
  );
}
