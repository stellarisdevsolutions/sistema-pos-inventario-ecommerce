import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Metadata } from "next";
import { getStoreCategories, getStoreProductBySlug, getStoreProducts, getStoreVariants } from "@/app/actions/store";
import { getStoreSettings } from "@/lib/store-settings-server";
import { StorefrontDisabled } from "@/components/store/storefront-disabled";
import { ProductDetailClient } from "./product-client";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await connection();
  const [{ slug }, settings] = await Promise.all([params, getStoreSettings()]);
  if (!settings.enableStorefront) {
    return {
      title: `${settings.storeName} | Tienda pausada`,
    };
  }
  const product = await getStoreProductBySlug(slug);

  if (!product) {
    return {
      title: `Producto no encontrado | ${settings.storeName}`,
    };
  }

  return {
    title: `${product.name} | ${settings.storeName}`,
    description:
      product.description ||
      `Consulta el precio y la disponibilidad de ${product.name}.`,
  };
}

async function ProductDataLoader({ params }: PageProps) {
  await connection();
  const settings = await getStoreSettings();
  if (!settings.enableStorefront) {
    return <StorefrontDisabled settings={settings} />;
  }

  const { slug } = await params;
  const product = await getStoreProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const [allProducts, categories, variants] = await Promise.all([
    getStoreProducts(),
    getStoreCategories(),
    product.modelCode ? getStoreVariants(product.modelCode) : [],
  ]);
  const relatedCandidates = allProducts.filter(
    (p) => p.id !== product.id && (!product.modelCode || p.modelCode !== product.modelCode)
  );
  const sameCategory = relatedCandidates.filter(
    (p) => p.category?.id && p.category.id === product.category?.id
  );
  const fallbackOthers = relatedCandidates.filter(
    (p) => !p.category?.id || p.category.id !== product.category?.id
  );
  const relatedProducts = [...sameCategory, ...fallbackOthers].slice(0, 4);

  return <ProductDetailClient product={product} variants={variants} relatedProducts={relatedProducts} categories={categories} />;
}

export default function ProductDetailPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-store-bg flex items-center justify-center p-8 font-store">
          <div className="text-center space-y-3">
            <div className="h-8 w-8 border-2 border-store-border border-t-store-primary rounded-full animate-spin mx-auto" />
            <p className="text-xs text-store-muted">
              Cargando producto...
            </p>
          </div>
        </div>
      }
    >
      <ProductDataLoader params={params} />
    </Suspense>
  );
}
