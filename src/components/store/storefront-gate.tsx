import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { getStoreSettings } from "@/lib/store-settings-server";
import { StorefrontDisabled } from "./storefront-disabled";

async function StorefrontGateLoader({ children }: { children: ReactNode }) {
  await connection();
  const settings = await getStoreSettings();
  if (!settings.enableStorefront) {
    return <StorefrontDisabled settings={settings} />;
  }
  return <>{children}</>;
}

export function StorefrontGate({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-store-bg flex items-center justify-center p-8 font-store">
          <div className="h-8 w-8 border-2 border-store-border border-t-store-primary rounded-full animate-spin" />
        </div>
      }
    >
      <StorefrontGateLoader>{children}</StorefrontGateLoader>
    </Suspense>
  );
}
