import { Suspense } from "react";
import { connection } from "next/server";
import { getStoreProducts, getStoreCategories } from "@/app/actions/store";
import { getStoreSettings } from "@/lib/store-settings-server";
import { StorefrontDisabled } from "@/components/store/storefront-disabled";
import { HomeClient } from "./home-client";

async function HomeDataLoader() {
  await connection();
  const settings = await getStoreSettings();
  if (!settings.enableStorefront) {
    return <StorefrontDisabled settings={settings} />;
  }

  const [products, categories] = await Promise.all([
    getStoreProducts(),
    getStoreCategories(),
  ]);

  return <HomeClient products={products} categories={categories} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-store-surface/65 font-store pb-24 md:pb-0">
          <div className="h-14 md:h-[68px] bg-store-ink-soft" />
          <div className="hidden md:block h-11 bg-store-ink" />
          <div className="store-width py-4 sm:py-7 md:py-9 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">
              <div className="order-2 lg:order-1 lg:col-span-3 h-28 lg:h-80 rounded-3xl bg-white border border-store-border/60 animate-pulse" />
              <div className="order-1 lg:order-2 lg:col-span-9 h-72 sm:h-80 rounded-3xl bg-store-ink/20 animate-pulse" />
            </div>
            <div className="store-grid">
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
      <HomeDataLoader />
    </Suspense>
  );
}
