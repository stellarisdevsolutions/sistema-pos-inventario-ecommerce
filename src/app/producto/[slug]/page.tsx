import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { Metadata } from "next";
import { getStoreCategories, getStoreProductBySlug, getStoreProducts, getStoreVariants } from "@/app/actions/store";
import { getStoreSettings } from "@/lib/store-settings-server";
import { StorefrontDisabled } from "@/components/store/storefront-disabled";
import { ProductDetailSkeleton } from "@/components/store/product-detail-skeleton";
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
  const sameBrand = relatedCandidates
    .filter(
      (p) =>
        (!p.category?.id || p.category.id !== product.category?.id) &&
        p.brand?.id &&
        p.brand.id === product.brand?.id
    )
    .sort(
      (a, b) =>
        Math.abs(a.price - product.price) - Math.abs(b.price - product.price)
    );
  const closestByPrice = relatedCandidates
    .filter(
      (p) =>
        (!p.category?.id || p.category.id !== product.category?.id) &&
        (!p.brand?.id || p.brand.id !== product.brand?.id)
    )
    .sort(
      (a, b) =>
        Math.abs(a.price - product.price) - Math.abs(b.price - product.price)
    );
  const relatedProducts = [
    ...sameCategory,
    ...sameBrand,
    ...closestByPrice,
  ].slice(0, 8);

  return <ProductDetailClient product={product} variants={variants} relatedProducts={relatedProducts} categories={categories} />;
}

export default function ProductDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDataLoader params={params} />
    </Suspense>
  );
}
