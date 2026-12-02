"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { StoreCategory, StoreProduct } from "@/app/actions/store";
import { StoreHeader } from "@/components/layout/store-header";
import { StoreFooter } from "@/components/layout/store-footer";
import { StoreCartSheet } from "@/components/layout/store-cart-sheet";
import { StoreProductCard } from "@/components/store/product-card";
import { useCart } from "@/context/cart-context";
import { useStoreSettings } from "@/context/store-settings-context";
import { formatCurrency } from "@/lib/currency";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  ShoppingCart,
} from "lucide-react";
import { toast } from "sonner";

interface ProductClientProps {
  product: StoreProduct;
  relatedProducts: StoreProduct[];
  variants: StoreProduct[];
  categories?: StoreCategory[];
}

const subscribeNoop = () => () => {};
const getOriginSnapshot = () => window.location.origin;
const getOriginServerSnapshot = () => "";

export function ProductDetailClient({
  product: initialProduct,
  variants,
  relatedProducts,
  categories = [],
}: ProductClientProps) {
  const { settings } = useStoreSettings();
  const whatsappNumber = settings.storeWhatsapp.replace(/\D/g, "");
  const [variantId, setVariantId] = useState(initialProduct.id);
  const product =
    variants.find((variant) => variant.id === variantId) ?? initialProduct;
  const origin = useSyncExternalStore(
    subscribeNoop,
    getOriginSnapshot,
    getOriginServerSnapshot,
  );
  const saleName = product.variant
    ? product.name + " — " + product.variant
    : product.name;
  const images =
    product.images.length > 0 ? product.images : [product.imageUrl];
  const [selectedImage, setSelectedImage] = useState(
    images[0] || product.imageUrl,
  );
  const [quantity, setQuantity] = useState(1);

  const { addToCart, toggleFavorite, isFavorite } = useCart();
  const isFav = isFavorite(product.id);
  const inStock = product.stock > 0;
  const galleryRef = useRef<HTMLDivElement>(null);
  const relatedSliderRef = useRef<HTMLDivElement>(null);
  const activeImageIndex = Math.max(0, images.indexOf(selectedImage));

  const selectSlide = (index: number) => {
    const safeIdx = Math.max(0, Math.min(index, images.length - 1));
    const nextImg = images[safeIdx];
    if (nextImg) setSelectedImage(nextImg);
    const el = galleryRef.current;
    if (el && el.clientWidth > 0) {
      el.scrollTo({ left: safeIdx * el.clientWidth, behavior: "smooth" });
    }
  };

  const handleGalleryScroll = () => {
    const el = galleryRef.current;
    if (!el || el.clientWidth === 0 || images.length <= 1) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    const clamped = Math.max(0, Math.min(idx, images.length - 1));
    if (images[clamped] && images[clamped] !== selectedImage) {
      setSelectedImage(images[clamped]);
    }
  };

  const scrollRelated = (direction: -1 | 1) => {
    const el = relatedSliderRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.75));
    el.scrollBy({ left: direction * distance, behavior: "smooth" });
  };

  const switchToVariant = (next: StoreProduct) => {
    setVariantId(next.id);
    setSelectedImage(next.imageUrl);
    setQuantity(1);
    galleryRef.current?.scrollTo({ left: 0, behavior: "auto" });
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `/producto/${next.slug}`);
    }
  };

  // Extraer dimensiones de atributos estructurados si existen
  const hasStructuredAttrs = variants.some(
    (v) => v.attributes && Object.keys(v.attributes).length > 0,
  );

  const attributeDimensions: {
    name: string;
    type: "text" | "color";
    options: {
      value: string;
      hex?: string;
      image?: string;
      available: boolean;
    }[];
  }[] = [];

  if (hasStructuredAttrs) {
    const dimMap = new Map<
      string,
      { type: "text" | "color"; values: Map<string, string | undefined> }
    >();
    const modelOpts = product.modelOptions ?? [];
    for (const cfg of modelOpts) {
      const valMap = new Map<string, string | undefined>();
      for (const v of cfg.values) {
        valMap.set(v.name, v.hex);
      }
      dimMap.set(cfg.name, { type: cfg.type, values: valMap });
    }
    for (const v of variants) {
      if (!v.attributes) continue;
      for (const [k, rawVal] of Object.entries(v.attributes)) {
        const cleanVal = rawVal.includes("|") ? rawVal.split("|")[0] : rawVal;
        const hexFromVal = rawVal.includes("|")
          ? rawVal.split("|")[1]
          : v.variantColor || undefined;
        let dim = dimMap.get(k);
        if (!dim) {
          dim = {
            type:
              k.toLowerCase().includes("color") || Boolean(v.variantColor)
                ? "color"
                : "text",
            values: new Map(),
          };
          dimMap.set(k, dim);
        }
        if (!dim.values.has(cleanVal)) {
          dim.values.set(cleanVal, hexFromVal);
        } else if (!dim.values.get(cleanVal) && hexFromVal) {
          dim.values.set(cleanVal, hexFromVal);
        }
      }
    }

    for (const [dimName, info] of dimMap.entries()) {
      const currentAttrs = product.attributes ?? {};
      const opts = Array.from(info.values.entries())
        .filter(([val]) =>
          variants.some((v) => {
            const raw = v.attributes?.[dimName];
            return (raw?.includes("|") ? raw.split("|")[0] : raw) === val;
          }),
        )
        .map(([val, hex]) => {
          const matchingVariant = variants.find((v) => {
            if (!v.attributes) return false;
            const raw = v.attributes[dimName];
            if ((raw?.includes("|") ? raw.split("|")[0] : raw) !== val)
              return false;
            return Object.entries(currentAttrs).every(([k, currVal]) => {
              if (k === dimName) return true;
              const otherRaw = v.attributes?.[k];
              const cleanOther = otherRaw?.includes("|")
                ? otherRaw.split("|")[0]
                : otherRaw;
              const cleanCurr = currVal.includes("|")
                ? currVal.split("|")[0]
                : currVal;
              return cleanOther === cleanCurr;
            });
          });
          const variantWithVal =
            matchingVariant ??
            variants.find((v) => {
              const raw = v.attributes?.[dimName];
              return (raw?.includes("|") ? raw.split("|")[0] : raw) === val;
            });
          const anyWithVal = variants.some((v) => {
            const raw = v.attributes?.[dimName];
            return (
              (raw?.includes("|") ? raw.split("|")[0] : raw) === val &&
              v.stock > 0
            );
          });
          return {
            value: val,
            hex,
            image: variantWithVal?.imageUrl,
            available: matchingVariant ? matchingVariant.stock > 0 : anyWithVal,
          };
        });
      if (opts.length > 0) {
        attributeDimensions.push({
          name: dimName,
          type: info.type,
          options: opts,
        });
      }
    }
  }

  const handleSelectAttribute = (dimName: string, val: string) => {
    const currentAttrs = product.attributes ?? {};
    const exact = variants.find((v) => {
      if (!v.attributes) return false;
      const raw = v.attributes[dimName];
      if ((raw?.includes("|") ? raw.split("|")[0] : raw) !== val) return false;
      return Object.entries(currentAttrs).every(([k, currVal]) => {
        if (k === dimName) return true;
        const otherRaw = v.attributes?.[k];
        const cleanOther = otherRaw?.includes("|")
          ? otherRaw.split("|")[0]
          : otherRaw;
        const cleanCurr = currVal.includes("|")
          ? currVal.split("|")[0]
          : currVal;
        return cleanOther === cleanCurr;
      });
    });
    const fallback =
      variants.find((v) => {
        const raw = v.attributes?.[dimName];
        return (
          (raw?.includes("|") ? raw.split("|")[0] : raw) === val && v.stock > 0
        );
      }) ??
      variants.find((v) => {
        const raw = v.attributes?.[dimName];
        return (raw?.includes("|") ? raw.split("|")[0] : raw) === val;
      });
    const target = exact ?? fallback;
    if (target) switchToVariant(target);
  };

  const handleAddToCart = () => {
    if (!inStock) return;
    addToCart({
      id: product.id,
      name: saleName,
      price: product.price,
      image: selectedImage,
      quantity,
      selectedVariant: product.variant || undefined,
      selectedColor: product.variantColor || undefined,
      maxStock: product.stock,
    });
  };

  const handleShare = async () => {
    const shareUrl = origin
      ? `${origin}/producto/${product.slug}`
      : window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Mira ${saleName} en nuestra tienda online:`,
          url: shareUrl,
        });
        return;
      } catch {
        // usuario canceló o navegador no soportó
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Enlace copiado al portapapeles", {
        description: "Puedes compartirlo por WhatsApp o redes sociales.",
      });
    } catch {
      toast.info("Copia el enlace desde tu navegador", {
        description: shareUrl,
      });
    }
  };

  const totalCalculated = product.price * quantity;
  const totalBs = formatCurrency(totalCalculated);

  const productSharePath = origin
    ? `${origin}/producto/${product.slug}`
    : `/producto/${product.slug}`;
  const whatsappMessage = encodeURIComponent(
    `¡Hola! Me interesa comprar en su tienda online:\n\n` +
      `📦 *${saleName}*\n` +
      `🔢 Cantidad: ${quantity} unidad(es)\n` +
      `💰 Subtotal: ${totalBs}\n` +
      `🔗 Enlace: ${productSharePath}\n\n` +
      `¿Me pueden confirmar la disponibilidad?`,
  );

  return (
    <div className="min-h-screen bg-store-surface/65 md:bg-store-bg text-store-ink font-store flex flex-col pb-28 md:pb-0 selection:bg-store-primary selection:text-store-on-primary">
      <StoreHeader
        categories={categories}
        activeCategory={product.category?.slug}
      />

      {/* Migas de Pan Desktop */}
      <nav
        aria-label="Migas de pan"
        className="hidden md:block border-b border-store-border bg-white py-3 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-[1380px] mx-auto flex items-center gap-2 text-xs text-store-muted overflow-x-auto whitespace-nowrap no-scrollbar">
          <Link href="/" className="hover:text-store-ink transition-colors">
            Inicio
          </Link>
          <ChevronRight className="h-3 w-3 shrink-0" />
          <Link
            href="/catalogo"
            className="hover:text-store-ink transition-colors"
          >
            Catálogo
          </Link>
          {product.category && (
            <>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <Link
                href={`/catalogo?cat=${product.category.slug}`}
                className="hover:text-store-ink transition-colors"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <ChevronRight className="h-3 w-3 shrink-0" />
          <span
            className="text-store-ink font-semibold truncate max-w-sm"
            aria-current="page"
          >
            {product.name}
          </span>
        </div>
      </nav>

      {/* Ficha principal */}
      <main className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-0 md:py-10 flex-1 space-y-8 md:space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0 md:gap-8 lg:gap-12 items-start">
          {/* Izquierda: Escenario fotográfico deslizable */}
          <div className="min-w-0 lg:sticky lg:top-32 space-y-3">
            <div className="-mx-4 sm:-mx-6 md:mx-0 bg-store-surface md:rounded-3xl md:border md:border-store-border/80 aspect-square relative overflow-hidden">
              {/* Controles flotantes arriba */}
              <div className="absolute top-3.5 left-3.5 right-3.5 sm:top-4 sm:left-4 sm:right-4 z-10 flex items-center justify-between pointer-events-none">
                <Link
                  href="/catalogo"
                  aria-label="Volver al catálogo"
                  className="pointer-events-auto md:hidden size-11 rounded-2xl bg-white/95 border border-store-border/75 text-store-ink flex items-center justify-center shadow-xs"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Link>

                <div className="pointer-events-auto flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="size-11 rounded-2xl bg-white/95 border border-store-border/75 hover:bg-white text-store-ink flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                    title="Compartir producto"
                    aria-label="Compartir enlace"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(product.id)}
                    className={`hidden md:flex size-11 rounded-2xl border items-center justify-center shadow-xs transition-colors cursor-pointer ${
                      isFav
                        ? "bg-store-ink border-store-ink text-store-primary"
                        : "bg-white/95 border-store-border/75 hover:bg-white text-store-ink"
                    }`}
                    title={
                      isFav ? "Quitar de favoritos" : "Guardar en favoritos"
                    }
                    aria-pressed={isFav}
                    aria-label={
                      isFav ? "Quitar de favoritos" : "Guardar en favoritos"
                    }
                  >
                    <Heart
                      className={`h-4 w-4 ${isFav ? "fill-current" : ""}`}
                    />
                  </button>
                </div>
              </div>

              {/* Pista deslizable horizontal (táctil en móvil + flechas en PC) */}
              <div
                ref={galleryRef}
                onScroll={handleGalleryScroll}
                className="flex h-full w-full overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth"
              >
                {images.map((img, idx) => (
                  <div
                    key={`${img}-${idx}`}
                    className="relative h-full w-full shrink-0 snap-center"
                  >
                    <Image
                      unoptimized
                      fill
                      priority={idx === 0}
                      src={img}
                      alt={`${product.name} - imagen ${idx + 1}`}
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    disabled={activeImageIndex <= 0}
                    onClick={() => selectSlide(activeImageIndex - 1)}
                    aria-label="Imagen anterior"
                    className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-white/90 border border-store-border text-store-ink shadow-xs items-center justify-center hover:bg-white transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={activeImageIndex >= images.length - 1}
                    onClick={() => selectSlide(activeImageIndex + 1)}
                    aria-label="Siguiente imagen"
                    className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-white/90 border border-store-border text-store-ink shadow-xs items-center justify-center hover:bg-white transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  <div className="absolute bottom-8 md:bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 rounded-full bg-black/30 backdrop-blur-xs px-2.5 py-1.5">
                    {images.map((img, idx) => (
                      <button
                        key={`dot-${img}-${idx}`}
                        type="button"
                        onClick={() => selectSlide(idx)}
                        aria-label={`Ver imagen ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          activeImageIndex === idx
                            ? "w-4 bg-white"
                            : "w-1.5 bg-white/55 hover:bg-white/80"
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="hidden md:flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectSlide(idx)}
                    className={`relative h-16 w-16 rounded-2xl bg-store-surface border-2 overflow-hidden transition-[border-color] duration-150 shrink-0 cursor-pointer ${
                      activeImageIndex === idx
                        ? "border-store-ink"
                        : "border-transparent hover:border-store-border"
                    }`}
                    title={`Ver imagen ${idx + 1}`}
                  >
                    <Image
                      unoptimized
                      fill
                      src={img}
                      alt={`${product.name} - vista ${idx + 1}`}
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Derecha: Hoja blanca curva superpuesta en móvil / columna limpia desktop */}
          <div className="min-w-0 -mx-4 sm:-mx-6 px-5 pt-6 pb-6 -mt-6 rounded-t-[28px] bg-white shadow-[0_-8px_24px_rgba(15,23,42,0.06)] relative z-10 md:mx-0 md:mt-0 md:rounded-none md:p-0 md:shadow-none md:bg-transparent space-y-5 md:space-y-6">
            {images.length > 1 && (
              <div className="flex md:hidden items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectSlide(idx)}
                    className={`relative h-14 w-14 rounded-2xl bg-store-surface border-2 overflow-hidden shrink-0 cursor-pointer ${
                      activeImageIndex === idx
                        ? "border-store-ink"
                        : "border-transparent"
                    }`}
                    title={`Ver imagen ${idx + 1}`}
                  >
                    <Image
                      unoptimized
                      fill
                      src={img}
                      alt={`${product.name} - vista ${idx + 1}`}
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs min-w-0 flex-wrap">
                    <Link
                      href={
                        product.category
                          ? `/catalogo?cat=${product.category.slug}`
                          : "/catalogo"
                      }
                      className="max-w-full rounded-full bg-store-primary-tint px-2.5 py-0.5 font-bold text-store-ink hover:underline truncate"
                    >
                      {product.category ? product.category.name : "Catálogo"}
                    </Link>
                  </div>

                  <h1 className="wrap-anywhere text-2xl sm:text-3xl lg:text-4xl font-extrabold text-store-ink tracking-[-0.03em] leading-[1.1]">
                    {product.name}
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={() => toggleFavorite(product.id)}
                  className={`md:hidden size-11 rounded-full border flex items-center justify-center shadow-2xs shrink-0 cursor-pointer ${
                    isFav
                      ? "bg-store-ink border-store-ink text-store-primary"
                      : "bg-white border-store-border text-store-ink"
                  }`}
                  aria-pressed={isFav}
                  aria-label={
                    isFav ? "Quitar de favoritos" : "Guardar en favoritos"
                  }
                >
                  <Heart
                    className={`h-4 w-4 ${isFav ? "fill-current" : ""}`}
                  />
                </button>
              </div>

              {product.description && (
                <p className="wrap-anywhere text-sm text-store-muted whitespace-pre-line leading-relaxed">
                  {product.description}
                </p>
              )}

              {/* Precio debajo de la descripción + estado sin contador */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div>
                  <span className="text-3xl font-extrabold text-store-ink tabular-nums block leading-none">
                    {formatCurrency(product.price)}
                  </span>
                  <p className="text-[11px] text-store-muted mt-1">
                    Precio por unidad
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-full bg-store-surface border border-store-border/60 px-3 py-1.5 text-xs">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      inStock ? "bg-store-success" : "bg-store-muted"
                    }`}
                  />
                  <span
                    className={
                      inStock
                        ? "text-store-ink font-semibold"
                        : "text-store-muted font-medium"
                    }
                  >
                    {inStock ? "En stock" : "Agotado"}
                  </span>
                </div>
              </div>
            </div>

            {/* Selectores de variantes (solo círculo hex en colores) */}
            {variants.length > 0 && attributeDimensions.length > 0 ? (
              <div className="space-y-4 pt-4 border-t border-store-border">
                {attributeDimensions.map((dim) => {
                  const currentRaw = product.attributes?.[dim.name];
                  const currentVal = currentRaw?.includes("|")
                    ? currentRaw.split("|")[0]
                    : currentRaw;
                  const isColorDim =
                    dim.type === "color" ||
                    dim.options.every((o) => Boolean(o.hex));

                  return (
                    <fieldset key={dim.name} className="min-w-0 space-y-2.5">
                      <legend className="text-xs font-medium text-store-muted">
                        {dim.name}:{" "}
                        <span className="text-store-ink font-semibold">
                          {currentVal}
                        </span>
                      </legend>
                      <div className="flex flex-wrap gap-2.5">
                        {dim.options.map((opt) => {
                          const selected = currentVal === opt.value;
                          if (isColorDim) {
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                aria-pressed={selected}
                                aria-label={`${dim.name}: ${opt.value}${
                                  !opt.available ? " (agotado)" : ""
                                }`}
                                title={opt.value}
                                onClick={() =>
                                  handleSelectAttribute(dim.name, opt.value)
                                }
                                className={`size-11 rounded-full border border-black/15 transition-transform duration-150 cursor-pointer ${
                                  selected
                                    ? "ring-2 ring-offset-2 ring-store-ink scale-105"
                                    : "hover:scale-105"
                                } ${!opt.available ? "opacity-40" : ""}`}
                                style={{
                                  backgroundColor: opt.hex || "#cbd5e1",
                                }}
                              />
                            );
                          }

                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={selected}
                              onClick={() =>
                                handleSelectAttribute(dim.name, opt.value)
                              }
                              className={`max-w-full flex-wrap wrap-anywhere rounded-xl min-h-11 min-w-12 px-3.5 border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                                selected
                                  ? "bg-store-ink border-store-ink text-white font-bold shadow-2xs"
                                  : "bg-white border-store-border text-store-ink hover:border-store-ink"
                              } ${!opt.available ? "opacity-50" : ""}`}
                            >
                              <span>{opt.value}</span>
                              {!opt.available && (
                                <span className="text-[11px] opacity-75">
                                  (Agotado)
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })}
              </div>
            ) : variants.length > 0 ? (
              <fieldset className="min-w-0 space-y-2.5 pt-4 border-t border-store-border">
                <legend className="text-xs font-medium text-store-muted">
                  {product.variantSelector || "Opción"}:{" "}
                  <span className="text-store-ink font-semibold">
                    {product.variant}
                  </span>
                </legend>
                <div className="flex flex-wrap gap-2.5">
                  {variants.map((option) => {
                    const selected = option.id === product.id;
                    if (
                      variants.every((v) => Boolean(v.variantColor)) &&
                      option.variantColor
                    ) {
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={selected}
                          aria-label={`${product.variantSelector || "Color"}: ${
                            option.variant ?? ""
                          }${option.stock === 0 ? " (agotado)" : ""}`}
                          title={option.variant ?? undefined}
                          onClick={() => switchToVariant(option)}
                          className={`size-11 rounded-full border border-black/15 transition-transform duration-150 cursor-pointer ${
                            selected
                              ? "ring-2 ring-offset-2 ring-store-ink scale-105"
                              : "hover:scale-105"
                          } ${option.stock === 0 ? "opacity-40" : ""}`}
                          style={{ backgroundColor: option.variantColor }}
                        />
                      );
                    }

                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={selected}
                        className={`max-w-full flex-wrap wrap-anywhere rounded-xl min-h-11 px-3.5 border text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                          selected
                            ? "bg-store-ink border-store-ink text-white font-bold shadow-2xs"
                            : "bg-white border-store-border text-store-ink hover:border-store-ink"
                        } ${option.stock === 0 ? "opacity-50" : ""}`}
                        onClick={() => switchToVariant(option)}
                      >
                        <span>{option.variant}</span>
                        {option.stock === 0 && (
                          <span className="text-[11px] opacity-75">
                            (Agotado)
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : null}

            {/* Cantidad + Subtotal */}
            <div className="pt-4 border-t border-store-border flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-medium text-store-muted">
                  Cantidad
                </span>
                <div className="inline-flex items-center rounded-full bg-store-surface">
                  <button
                    type="button"
                    disabled={quantity <= 1 || !inStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="size-11 rounded-full flex items-center justify-center text-store-ink hover:bg-store-bg disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    title="Disminuir cantidad"
                    aria-label="Disminuir cantidad"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 font-semibold text-sm text-store-ink tabular-nums select-none">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    disabled={quantity >= product.stock || !inStock}
                    onClick={() =>
                      setQuantity((q) => Math.min(product.stock, q + 1))
                    }
                    className="size-11 rounded-full flex items-center justify-center text-store-ink hover:bg-store-bg disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    title="Aumentar cantidad"
                    aria-label="Aumentar cantidad"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="ml-auto text-right">
                <span className="text-[11px] text-store-muted block">
                  Subtotal
                </span>
                <span className="text-base font-bold text-store-ink tabular-nums">
                  {totalBs}
                </span>
              </div>
            </div>

            {/* Botones de compra (desktop): Añadir al carrito + Pedir por WhatsApp */}
            <div
              className={`hidden md:grid gap-3 pt-1 ${
                whatsappNumber ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1"
              }`}
            >
              <button
                type="button"
                disabled={!inStock}
                onClick={handleAddToCart}
                className="h-12 rounded-2xl bg-store-ink hover:bg-store-ink-soft text-white text-sm font-bold flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>{inStock ? "Añadir al carrito" : "Agotado"}</span>
              </button>

              {whatsappNumber && (
                <a
                  href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-12 rounded-2xl bg-store-primary hover:bg-store-primary-hover text-store-on-primary text-sm font-extrabold flex items-center justify-center gap-2 transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] shadow-xs"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Pedir por WhatsApp</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Slider horizontal de productos relacionados (misma categoría o parecidos) */}
        {relatedProducts.length > 0 && (
          <section className="space-y-5 pt-8 md:pt-10 border-t border-store-border">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-[-0.02em] text-store-ink">
                  También te puede interesar
                </h2>
                <p className="text-xs text-store-muted mt-1">
                  {product.category
                    ? `Más opciones en ${product.category.name}.`
                    : "Productos similares seleccionados para ti."}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden sm:flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => scrollRelated(-1)}
                    aria-label="Deslizar productos relacionados a la izquierda"
                    className="h-9 w-9 rounded-full bg-white border border-store-border hover:bg-store-surface text-store-ink flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollRelated(1)}
                    aria-label="Deslizar productos relacionados a la derecha"
                    className="h-9 w-9 rounded-full bg-white border border-store-border hover:bg-store-surface text-store-ink flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <Link
                  href={
                    product.category
                      ? `/catalogo?cat=${product.category.slug}`
                      : "/catalogo"
                  }
                  className="text-xs font-bold text-store-ink hover:underline ml-1"
                >
                  Ver más →
                </Link>
              </div>
            </div>

            <div
              ref={relatedSliderRef}
              className="-mx-4 px-4 sm:mx-0 sm:px-0 flex items-stretch gap-3 sm:gap-5 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 scroll-smooth"
            >
              {relatedProducts.map((p) => (
                <div
                  key={p.id}
                  className="w-[62vw] max-w-[230px] sm:w-[240px] lg:w-[calc((100%-3.75rem)/4)] shrink-0 snap-start"
                >
                  <StoreProductCard product={p} />
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Barra fija inferior de compra en móvil */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-lg border-t border-store-border shadow-[0_-8px_24px_rgba(12,70,81,0.08)] px-4 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center gap-2">
        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          aria-label={isFav ? "Quitar de favoritos" : "Guardar en favoritos"}
          className={`h-11 w-11 rounded-2xl border flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform ${
            isFav
              ? "bg-store-ink border-store-ink text-store-primary"
              : "bg-white border-store-border text-store-ink"
          }`}
        >
          <Heart className={`h-5 w-5 ${isFav ? "fill-current" : ""}`} />
        </button>

        <button
          type="button"
          disabled={!inStock}
          onClick={handleAddToCart}
          className="min-w-0 flex-1 min-h-11 rounded-2xl bg-store-ink hover:bg-store-ink-soft text-white font-bold text-xs px-2 sm:px-3 flex items-center justify-center gap-1.5 text-center shadow-sm transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.99]"
        >
          <ShoppingCart className="hidden h-4 w-4 shrink-0 min-[380px]:block" />
          <span>
            {inStock ? "Añadir al carrito" : "Agotado"}
          </span>
        </button>

        {whatsappNumber && (
          <a
            href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 rounded-2xl bg-store-primary hover:bg-store-primary-hover text-store-on-primary font-extrabold text-xs px-2.5 sm:px-3.5 flex items-center justify-center gap-1.5 shadow-sm shrink-0 transition-colors active:scale-[0.99]"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>WhatsApp</span>
          </a>
        )}
      </div>

      <StoreCartSheet />

      <StoreFooter />
    </div>
  );
}
