import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { StorePage } from "@/components/store/store-page";
import { StorefrontDisabled } from "@/components/store/storefront-disabled";
import { getStoreSettings } from "@/lib/store-settings-server";

async function NosotrosContent() {
  await connection();
  const settings = await getStoreSettings();
  if (!settings.enableStorefront) {
    return <StorefrontDisabled settings={settings} />;
  }

  return (
    <StorePage>
      <article className="max-w-3xl space-y-7">
        <p className="text-store-muted">Nosotros</p>
        <h1 className="store-title">{settings.storeName}</h1>
        <p className="text-xl leading-relaxed">
          En nuestro catálogo puedes consultar precios, comparar opciones
          disponibles y armar tu pedido.
        </p>
        <p>
          Al elegir una variante verás su precio y sus existencias. Puedes
          guardar artículos en tu lista de deseos para volver a ellos desde este
          navegador.
        </p>
        {settings.storeAddress.trim() && (
          <p>
            <strong>Dirección</strong>
            <br />
            {settings.storeAddress}
          </p>
        )}
        <div className="flex gap-6">
          <Link className="store-button" href="/catalogo">
            Explorar el catálogo
          </Link>
          <Link className="store-text-action" href="/contacto">
            Contacto →
          </Link>
        </div>
      </article>
    </StorePage>
  );
}

export default function NosotrosPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-store-bg flex items-center justify-center p-8 font-store">
          <div className="h-8 w-8 border-2 border-store-border border-t-store-primary rounded-full animate-spin" />
        </div>
      }
    >
      <NosotrosContent />
    </Suspense>
  );
}
