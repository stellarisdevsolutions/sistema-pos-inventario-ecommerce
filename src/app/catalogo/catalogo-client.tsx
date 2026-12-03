"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { StoreHeader } from "@/components/layout/store-header";
import { StoreFooter } from "@/components/layout/store-footer";
import { StoreMobileNav } from "@/components/layout/store-mobile-nav";
import { StoreCartSheet } from "@/components/layout/store-cart-sheet";
import { StoreProductCard } from "@/components/store/product-card";
import { StoreProduct, StoreCategory } from "@/app/actions/store";
import { useCart } from "@/context/cart-context";
import { CURRENCY_SYMBOL } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

const ITEMS_PER_PAGE = 18;

function getPageNumbers(
  current: number,
  total: number,
): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

interface CatalogoClientProps {
  initialProducts: StoreProduct[];
  categories: StoreCategory[];
}

type PriceRangeKey = "all" | "under-250" | "250-1000" | "over-1000";

const PRICE_RANGES: { key: PriceRangeKey; label: string }[] = [
  { key: "all", label: "Cualquier precio" },
  { key: "under-250", label: `Hasta ${CURRENCY_SYMBOL} 250` },
  { key: "250-1000", label: `${CURRENCY_SYMBOL} 250 a ${CURRENCY_SYMBOL} 1.000` },
  { key: "over-1000", label: `Más de ${CURRENCY_SYMBOL} 1.000` },
];

export function CatalogoClient({
  initialProducts,
  categories,
}: CatalogoClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedCategory = searchParams.get("cat") || "todos";
  const urlQuery = searchParams.get("q") || "";
  const onlyFavs = searchParams.get("favs") === "true";

  const [localSearch, setLocalSearch] = useState<{
    base: string;
    value: string;
  }>({
    base: urlQuery,
    value: urlQuery,
  });
  const searchQuery =
    localSearch.base === urlQuery ? localSearch.value : urlQuery;
  const setSearchQuery = (nextVal: string) =>
    setLocalSearch({ base: urlQuery, value: nextVal });

  const [onlyInStock, setOnlyInStock] = useState(false);
  const [priceRange, setPriceRange] = useState<PriceRangeKey>("all");
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [sortBy, setSortBy] = useState<
    "recent" | "price-asc" | "price-desc" | "name-asc"
  >("recent");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const { favorites } = useCart();

  const visibleCategories = useMemo(
    () => categories.filter((c) => c.count > 0),
    [categories],
  );

  // Marcas reales extraídas dinámicamente de los productos publicados
  const availableBrands = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of initialProducts) {
      if (p.brand?.slug && p.brand.name) {
        map.set(p.brand.slug, p.brand.name);
      }
    }
    return [...map.entries()]
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [initialProducts]);

  const updateUrlParam = (updates: {
    cat?: string | null;
    favs?: boolean | null;
    q?: string | null;
  }) => {
    const params = new URLSearchParams(searchParams.toString());
    if (updates.cat !== undefined) {
      if (!updates.cat || updates.cat === "todos") params.delete("cat");
      else params.set("cat", updates.cat);
    }
    if (updates.favs !== undefined) {
      if (updates.favs) params.set("favs", "true");
      else params.delete("favs");
    }
    if (updates.q !== undefined) {
      if (updates.q && updates.q.trim()) params.set("q", updates.q.trim());
      else params.delete("q");
    }
    const qs = params.toString();
    router.replace(qs ? `/catalogo?${qs}` : "/catalogo", { scroll: false });
  };

  const setSelectedCategory = (cat: string) => {
    updateUrlParam({ cat });
  };

  const clearSearch = () => {
    setLocalSearch({ base: "", value: "" });
    if (urlQuery) {
      updateUrlParam({ q: null });
    }
  };

  const filteredProducts = useMemo(() => {
    return initialProducts
      .flatMap((p) => {
        if (
          selectedCategory !== "todos" &&
          p.category?.slug !== selectedCategory &&
          p.category?.name.toLowerCase() !== selectedCategory.toLowerCase()
        )
          return [];
        if (selectedBrand !== "all" && p.brand?.slug !== selectedBrand)
          return [];

        const query = searchQuery.trim().toLowerCase();
        const commonMatch = [
          p.name,
          p.description,
          p.brand?.name,
          p.category?.name,
        ].some((term) => term?.toLowerCase().includes(query));
        const options = (p.catalogOptions ?? []).filter((option) => {
          if (onlyFavs && !favorites.includes(option.id)) return false;
          if (onlyInStock && option.stock <= 0) return false;
          if (priceRange === "under-250" && option.price > 250) return false;
          if (
            priceRange === "250-1000" &&
            (option.price < 250 || option.price > 1000)
          )
            return false;
          if (priceRange === "over-1000" && option.price <= 1000) return false;
          return (
            commonMatch ||
            option.terms.some((term) => term.toLowerCase().includes(query))
          );
        });
        if (!options.length) return [];
        if (options.length === p.catalogOptions?.length) return [p];
        const first = options.find((option) => option.stock > 0) ?? options[0];
        const prices = options.map((option) => option.price);
        return [
          {
            ...p,
            id: first.id,
            slug: first.slug,
            imageUrl: first.imageUrl || p.imageUrl,
            price: first.price,
            stock: first.stock,
            totalStock: options.reduce((sum, option) => sum + option.stock, 0),
            minPrice: Math.min(...prices),
            maxPrice: Math.max(...prices),
          },
        ];
      })
      .sort((a, b) => {
        const priceA = a.minPrice ?? a.price;
        const priceB = b.minPrice ?? b.price;
        if (sortBy === "price-asc") return priceA - priceB;
        if (sortBy === "price-desc") return priceB - priceA;
        if (sortBy === "name-asc") return a.name.localeCompare(b.name);
        return b.id - a.id;
      });
  }, [
    initialProducts,
    selectedCategory,
    selectedBrand,
    onlyInStock,
    priceRange,
    searchQuery,
    sortBy,
    onlyFavs,
    favorites,
  ]);

  const filterSignature = `${selectedCategory}|${urlQuery}|${onlyFavs}|${selectedBrand}|${priceRange}|${onlyInStock}|${searchQuery}|${sortBy}`;
  const [pageState, setPageState] = useState<{ sig: string; page: number }>({
    sig: filterSignature,
    page: 1,
  });

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / ITEMS_PER_PAGE),
  );
  const currentPage =
    pageState.sig === filterSignature
      ? Math.min(Math.max(1, pageState.page), totalPages)
      : 1;

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const startItem =
    filteredProducts.length === 0
      ? 0
      : (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(
    currentPage * ITEMS_PER_PAGE,
    filteredProducts.length,
  );

  const goToPage = (nextPage: number) => {
    const safePage = Math.min(Math.max(1, nextPage), totalPages);
    setPageState({ sig: filterSignature, page: safePage });
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleResetFilters = () => {
    setLocalSearch({ base: "", value: "" });
    setOnlyInStock(false);
    setPriceRange("all");
    setSelectedBrand("all");
    router.replace("/catalogo", { scroll: false });
  };

  const selectedCategoryName = useMemo(() => {
    if (selectedCategory === "todos") return "Catálogo completo";
    const found = categories.find(
      (c) =>
        c.slug === selectedCategory ||
        c.name.toLowerCase() === selectedCategory.toLowerCase(),
    );
    return found ? found.name : selectedCategory;
  }, [selectedCategory, categories]);

  const activeFilterCount =
    (selectedCategory !== "todos" ? 1 : 0) +
    (onlyInStock ? 1 : 0) +
    (priceRange !== "all" ? 1 : 0) +
    (selectedBrand !== "all" ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0) +
    (onlyFavs ? 1 : 0);

  const hasActiveFilters = activeFilterCount > 0;

  const renderSidebarSections = () => (
    <div className="divide-y divide-store-border">
      {/* 1. Categorías (solo si existen categorías con productos) */}
      {visibleCategories.length > 0 && (
        <div className="pb-4 space-y-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-store-muted block">
            Categorías
          </span>
          <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("todos")}
              className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer ${
                selectedCategory === "todos"
                  ? "bg-store-surface text-store-ink font-semibold"
                  : "text-store-muted hover:text-store-ink hover:bg-store-surface/50"
              }`}
            >
              <span>Todas</span>
              <span className="text-xs opacity-75 tabular-nums">
                {initialProducts.length}
              </span>
            </button>

            {visibleCategories.map((cat) => {
              const isSelected =
                selectedCategory === cat.slug ||
                selectedCategory.toLowerCase() === cat.name.toLowerCase();
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-store-surface text-store-ink font-semibold"
                      : "text-store-muted hover:text-store-ink hover:bg-store-surface/50"
                  }`}
                >
                  <span className="truncate pr-2">{cat.name}</span>
                  <span className="text-xs opacity-75 tabular-nums shrink-0">
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Marcas (solo si existen en los productos reales) */}
      {availableBrands.length > 0 && (
        <div className={`${visibleCategories.length > 0 ? "py-4" : "pb-4"} space-y-2.5`}>
          <span className="text-xs font-bold uppercase tracking-wider text-store-muted block">
            Marcas
          </span>
          <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => {
                setSelectedBrand("all");
              }}
              className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer ${
                selectedBrand === "all"
                  ? "bg-store-surface text-store-ink font-semibold"
                  : "text-store-muted hover:text-store-ink hover:bg-store-surface/50"
              }`}
            >
              <span>Todas las marcas</span>
              {selectedBrand === "all" && (
                <span className="h-1.5 w-1.5 rounded-full bg-store-ink shrink-0" />
              )}
            </button>

            {availableBrands.map((b) => {
              const active = selectedBrand === b.slug;
              return (
                <button
                  key={b.slug}
                  type="button"
                  onClick={() => {
                    setSelectedBrand(b.slug);
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer ${
                    active
                      ? "bg-store-surface text-store-ink font-semibold"
                      : "text-store-muted hover:text-store-ink hover:bg-store-surface/50"
                  }`}
                >
                  <span className="truncate pr-2">{b.name}</span>
                  {active && (
                    <span className="h-1.5 w-1.5 rounded-full bg-store-ink shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. Rango de precio */}
      <div
        className={`${
          visibleCategories.length > 0 || availableBrands.length > 0
            ? "py-4"
            : "pb-4"
        } space-y-2.5`}
      >
        <span className="text-xs font-bold uppercase tracking-wider text-store-muted block">
          Precio
        </span>
        <div className="space-y-1">
          {PRICE_RANGES.map((range) => {
            const active = priceRange === range.key;
            return (
              <button
                key={range.key}
                type="button"
                onClick={() => {
                  setPriceRange(range.key);
                }}
                className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors cursor-pointer ${
                  active
                    ? "bg-store-surface text-store-ink font-semibold"
                    : "text-store-muted hover:text-store-ink hover:bg-store-surface/50"
                }`}
              >
                <span>{range.label}</span>
                {active && (
                  <span className="h-1.5 w-1.5 rounded-full bg-store-ink shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Disponibilidad */}
      <div className="py-4">
        <button
          type="button"
          onClick={() => setOnlyInStock(!onlyInStock)}
          className="w-full flex items-center justify-between py-1 text-sm font-medium text-store-ink cursor-pointer"
        >
          <span>Solo en stock</span>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
              onlyInStock ? "bg-store-ink" : "bg-store-border"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-store-bg shadow-2xs transition-transform duration-150 ease-out ${
                onlyInStock ? "translate-x-4" : "translate-x-0.5"
              }`}
            />
          </span>
        </button>
      </div>

      {hasActiveFilters && (
        <div className="pt-4">
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-sm font-semibold text-store-ink hover:underline cursor-pointer"
          >
            Restablecer filtros
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-store-surface/65 text-store-ink font-store flex flex-col pb-24 md:pb-0 selection:bg-store-primary selection:text-store-on-primary">
      <StoreHeader categories={categories} activeCategory={selectedCategory} />

      {/* Cabecera curva petróleo conectada al header */}
      <div className="store-catalog-banner text-white rounded-b-[28px] md:rounded-none shadow-sm">
        <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-6 pt-3 pb-5 sm:py-6">
          <nav
            aria-label="Migas de pan"
            className="flex items-center gap-1.5 text-xs text-white/60 mb-2 overflow-x-auto whitespace-nowrap no-scrollbar"
          >
            <Link href="/" className="hover:text-white transition-colors">
              Inicio
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            <Link
              href="/catalogo"
              className="hover:text-white transition-colors"
            >
              Catálogo
            </Link>
            {selectedCategory !== "todos" && (
              <>
                <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                <span className="text-white font-medium">
                  {selectedCategoryName}
                </span>
              </>
            )}
          </nav>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <h1 className="min-w-0 wrap-anywhere text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white">
              {onlyFavs
                ? "Lista de deseos"
                : urlQuery
                  ? `Resultados para “${urlQuery}”`
                  : selectedCategoryName}
            </h1>

            <div className="flex min-w-0 items-center gap-2.5 md:w-[min(45%,23rem)] md:shrink-0">
              {/* Buscador dentro de la cabecera en desktop */}
              <div className="hidden md:block relative min-w-0 flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-store-muted pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar en el catálogo..."
                  aria-label="Buscar en el catálogo"
                  className="w-full h-11 rounded-full bg-white text-store-ink placeholder:text-store-muted pl-10 pr-11 text-sm font-medium shadow-xs focus:outline-hidden focus:ring-2 focus:ring-store-primary/60"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-0 top-0 size-11 rounded-full flex items-center justify-center text-store-muted hover:text-store-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              {/* Buscador de la cabecera en móvil */}
              <div className="relative flex-1 min-w-0 md:hidden">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-store-muted pointer-events-none" />
                <input
                  id="catalog-mobile-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar productos o marca..."
                  aria-label="Buscar en el catálogo"
                  className="w-full h-11 rounded-full bg-white text-store-ink placeholder:text-store-muted pl-10 pr-11 text-base shadow-xs focus:outline-hidden focus:ring-2 focus:ring-store-primary/60"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-0 top-0 size-11 rounded-full flex items-center justify-center text-store-muted hover:text-store-ink cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                aria-label="Abrir filtros"
                className="h-11 w-11 rounded-full bg-white text-store-ink shadow-xs flex items-center justify-center relative shrink-0 active:scale-95 transition-transform cursor-pointer lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-store-primary text-store-on-primary text-[10px] font-extrabold h-5 min-w-5 px-1 rounded-full flex items-center justify-center tabular-nums ring-2 ring-store-ink">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Barra superior con contador de productos + ordenamiento */}
      <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-6 pt-4 sm:pt-5 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-store-muted tabular-nums">
          <span className="font-bold text-store-ink">
            {filteredProducts.length}
          </span>{" "}
          {filteredProducts.length === 1 ? "producto" : "productos"}
        </p>

        <div className="flex items-center gap-2 shrink-0">
          <label
            htmlFor="catalog-sort"
            className="text-sm font-medium text-store-muted hidden sm:inline"
          >
            Ordenar por
          </label>
          <div className="relative inline-flex items-center">
            <select
              id="catalog-sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | "recent"
                    | "price-asc"
                    | "price-desc"
                    | "name-asc",
                )
              }
              className="appearance-none bg-white border border-store-border hover:border-store-ink/40 text-store-ink text-sm font-semibold rounded-full h-11 pl-4 pr-9 shadow-2xs focus:outline-hidden focus:border-store-ink cursor-pointer"
            >
              <option value="recent">Más recientes</option>
              <option value="price-asc">Menor precio</option>
              <option value="price-desc">Mayor precio</option>
              <option value="name-asc">Nombre A - Z</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="h-4 w-4 text-store-muted pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
            />
          </div>
        </div>
      </div>

      {/* Layout principal de 2 columnas */}
      <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Sidebar desktop */}
          <aside className="hidden lg:block lg:col-span-3 sticky top-32 rounded-3xl border border-store-border/80 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.04)] p-5">
            {renderSidebarSections()}
          </aside>

          {/* Zona de productos */}
          <main className="min-w-0 lg:col-span-9 space-y-5">
            {hasActiveFilters && (
              <div className="-mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-2 overflow-x-auto no-scrollbar sm:flex-wrap pb-1">
                {onlyFavs && (
                  <button
                    type="button"
                    onClick={() => updateUrlParam({ favs: null })}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-store-border hover:bg-store-surface px-3.5 py-1.5 text-sm font-semibold text-store-ink whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>Favoritos</span>
                    <X className="h-3.5 w-3.5 text-store-muted" />
                  </button>
                )}
                {selectedCategory !== "todos" && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory("todos")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-store-border hover:bg-store-surface px-3.5 py-1.5 text-sm font-semibold text-store-ink whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>{selectedCategoryName}</span>
                    <X className="h-3.5 w-3.5 text-store-muted" />
                  </button>
                )}
                {priceRange !== "all" && (
                  <button
                    type="button"
                    onClick={() => setPriceRange("all")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-store-border hover:bg-store-surface px-3.5 py-1.5 text-sm font-semibold text-store-ink whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>
                      {PRICE_RANGES.find((r) => r.key === priceRange)?.label}
                    </span>
                    <X className="h-3.5 w-3.5 text-store-muted" />
                  </button>
                )}
                {selectedBrand !== "all" && (
                  <button
                    type="button"
                    onClick={() => setSelectedBrand("all")}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-store-border hover:bg-store-surface px-3.5 py-1.5 text-sm font-semibold text-store-ink whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>
                      {availableBrands.find((b) => b.slug === selectedBrand)
                        ?.name ?? selectedBrand}
                    </span>
                    <X className="h-3.5 w-3.5 text-store-muted" />
                  </button>
                )}
                {onlyInStock && (
                  <button
                    type="button"
                    onClick={() => setOnlyInStock(false)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-store-border hover:bg-store-surface px-3.5 py-1.5 text-sm font-semibold text-store-ink whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>Solo en stock</span>
                    <X className="h-3.5 w-3.5 text-store-muted" />
                  </button>
                )}
                {searchQuery && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white border border-store-border hover:bg-store-surface px-3.5 py-1.5 text-sm font-semibold text-store-ink whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <span>&ldquo;{searchQuery}&rdquo;</span>
                    <X className="h-3.5 w-3.5 text-store-muted" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-sm font-bold text-store-ink hover:underline ml-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Limpiar todo
                </button>
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <div className="rounded-3xl border border-store-border/80 bg-white px-6 py-14 text-center space-y-4 shadow-[0_2px_12px_rgba(12,70,81,0.04)]">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-store-surface border border-store-border text-store-muted">
                  <Search className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <p className="font-bold text-lg text-store-ink">
                    No encontramos productos con esos criterios
                  </p>
                  <p className="text-[15px] text-store-muted max-w-sm mx-auto leading-relaxed">
                    Prueba limpiando la búsqueda o seleccionando otra categoría
                    para ver el inventario disponible.
                  </p>
                </div>
                <Button
                  onClick={handleResetFilters}
                  className="bg-store-primary hover:bg-store-primary-hover text-store-on-primary text-sm font-extrabold rounded-full px-6 h-11 cursor-pointer"
                >
                  Ver todo el catálogo
                </Button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                  {paginatedProducts.map((p) => (
                    <StoreProductCard key={p.id} product={p} />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="flex flex-col items-center gap-3 pt-4 border-t border-store-border/80">
                    <p className="text-sm text-store-muted tabular-nums">
                      Mostrando{" "}
                      <span className="font-semibold text-store-ink">
                        {startItem}–{endItem}
                      </span>{" "}
                      de{" "}
                      <span className="font-semibold text-store-ink">
                        {filteredProducts.length}
                      </span>{" "}
                      productos
                    </p>

                    <nav
                      aria-label="Paginación del catálogo"
                      className="flex flex-wrap items-center justify-center gap-1.5"
                    >
                      <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => goToPage(currentPage - 1)}
                        aria-label="Página anterior"
                        className="h-10 w-10 rounded-full bg-white border border-store-border text-store-ink hover:bg-store-surface flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      {getPageNumbers(currentPage, totalPages).map(
                        (item, idx) =>
                          item === "ellipsis" ? (
                            <span
                              key={`ellipsis-${idx}`}
                              className="px-2 text-xs text-store-muted select-none"
                            >
                              …
                            </span>
                          ) : (
                            <button
                              key={item}
                              type="button"
                              onClick={() => goToPage(item)}
                              aria-label={`Ir a página ${item}`}
                              aria-current={
                                item === currentPage ? "page" : undefined
                              }
                              className={`h-10 min-w-10 px-3 rounded-full text-sm tabular-nums flex items-center justify-center transition-colors cursor-pointer ${
                                item === currentPage
                                  ? "bg-store-ink text-white font-bold shadow-xs"
                                  : "bg-white border border-store-border text-store-ink hover:bg-store-surface font-semibold"
                              }`}
                            >
                              {item}
                            </button>
                          ),
                      )}

                      <button
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() => goToPage(currentPage + 1)}
                        aria-label="Página siguiente"
                        className="h-10 w-10 rounded-full bg-white border border-store-border text-store-ink hover:bg-store-surface flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </nav>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Bottom sheet móvil de filtros */}
      <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="font-store bg-store-bg text-store-ink rounded-t-[28px] p-0 max-h-[85dvh] flex flex-col gap-0 border-t border-store-border"
        >
          <div className="w-10 h-1 rounded-full bg-store-border mx-auto mt-3 mb-1 shrink-0" />
          <div className="flex items-center justify-between px-5 py-3 border-b border-store-border shrink-0">
            <SheetTitle className="text-base font-bold text-store-ink">
              Filtros
            </SheetTitle>
            <div className="flex items-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="text-sm font-semibold text-store-ink hover:underline cursor-pointer"
                >
                  Limpiar
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Cerrar filtros"
                className="h-11 w-11 rounded-full text-store-muted hover:text-store-ink hover:bg-store-surface flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">
            {renderSidebarSections()}
          </div>

          <div className="px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] border-t border-store-border bg-store-bg shrink-0">
            <Button
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full bg-store-primary hover:bg-store-primary-hover text-store-on-primary font-extrabold text-sm rounded-xl h-12 cursor-pointer"
            >
              Mostrar {filteredProducts.length}{" "}
              {filteredProducts.length === 1 ? "producto" : "productos"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      <StoreCartSheet />
      <StoreMobileNav />

      <StoreFooter />
    </div>
  );
}
