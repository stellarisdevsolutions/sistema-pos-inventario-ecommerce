import { db } from "@/db";
import {
  products,
  categories,
  brands,
  productModels,
  type ProductOptionConfig,
} from "@/db/schema";
import { and, eq, desc } from "drizzle-orm";

export type SavedOption = Pick<
  StoreProduct,
  "id" | "slug" | "name" | "variant" | "price" | "imageUrl" | "stock" | "modelCode"
> & {
  category: { name: string } | null;
};

export interface StoreProduct {
  id: number;
  name: string;
  modelCode?: string | null;
  variant?: string | null;
  variantColor?: string | null;
  variantSelector?: string | null;
  attributes?: Record<string, string> | null;
  modelOptions?: ProductOptionConfig[] | null;
  slug: string;
  sku: string | null;
  barcode: string | null;
  description: string | null;
  price: number;
  stock: number;
  minStock: number;
  imageUrl: string;
  images: string[];
  category: {
    id: number;
    name: string;
    slug: string;
  } | null;
  brand?: {
    id: number;
    name: string;
    slug: string;
  } | null;
  isActive: boolean;
  isVisibleWeb: boolean;
  isFeatured: boolean;
  catalogOptions?: {
    id: number;
    slug: string;
    stock: number;
    price: number;
    terms: string[];
    colors: string[];
    imageUrl: string | null;
  }[];
  variantCount?: number;
  totalStock?: number;
  minPrice?: number;
  maxPrice?: number;
  colorSwatches?: { name: string; hex: string }[];
}

export interface StoreCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  count: number;
}

const DEFAULT_PRODUCT_IMAGE = "/product-placeholder.svg";

type ProductRow = typeof products.$inferSelect & {
  category: typeof categories.$inferSelect | null;
  model: typeof productModels.$inferSelect | null;
  brand: typeof brands.$inferSelect | null;
};

function toStoreProduct(
  p: ProductRow,
  fallbackImage?: string | null,
): StoreProduct {
  const baseImage = p.model?.imageUrl || null;
  const galleryImages = p.model?.images?.length
    ? p.model.images
    : (p.images ?? []);
  const imageUrl =
    p.imageUrl ||
    baseImage ||
    galleryImages[0] ||
    fallbackImage ||
    DEFAULT_PRODUCT_IMAGE;
  return {
    id: p.id,
    name: p.model?.name ?? p.name,
    slug: p.slug,
    sku: p.sku,
    barcode: p.barcode,
    modelCode: p.modelCode,
    variant: p.variant,
    variantColor: p.variantColor,
    variantSelector: p.model?.variantSelector,
    attributes: p.attributes ?? null,
    modelOptions: p.model?.options ?? null,
    description: p.description,
    price: Number(p.price),
    stock: p.stock,
    minStock: p.minStock,
    imageUrl,
    images: [
      ...new Set(
        [imageUrl, baseImage, ...galleryImages].filter((img): img is string =>
          Boolean(img && img.trim()),
        ),
      ),
    ],
    category: p.category,
    brand: p.brand
      ? { id: p.brand.id, name: p.brand.name, slug: p.brand.slug }
      : null,
    isActive: p.isActive,
    isVisibleWeb: p.isVisibleWeb,
    isFeatured: p.isFeatured,
  };
}

export async function getStoreProducts(): Promise<StoreProduct[]> {
  try {
    const rows = await db.query.products.findMany({
      where: and(
        eq(products.isActive, true),
        eq(products.isArchived, false),
        eq(products.isVisibleWeb, true),
      ),
      with: { category: true, model: true, brand: true },
      orderBy: [desc(products.id)],
    });
    const groups = new Map<string, ProductRow[]>();
    for (const row of rows) {
      const key = row.modelCode
        ? "model:" + row.modelCode
        : "product:" + row.id;
      const group = groups.get(key) ?? [];
      group.push(row);
      groups.set(key, group);
    }
    return [...groups.values()].map((group) => {
      const representative = group.find((row) => row.stock > 0) ?? group[0];
      const baseModelImage = representative.model?.imageUrl || null;
      const modelImage = group.find((row) => row.imageUrl || row.images[0]);
      const fallbackCover =
        modelImage?.imageUrl || modelImage?.images[0] || null;
      const repProduct = toStoreProduct(representative, fallbackCover);
      const baseGallery = representative.model?.images?.length
        ? representative.model.images
        : (representative.images ?? []);
      const product = baseModelImage
        ? {
            ...repProduct,
            imageUrl: baseModelImage,
            images: [
              ...new Set(
                [baseModelImage, repProduct.imageUrl, ...baseGallery].filter(
                  (img): img is string => Boolean(img && img.trim()),
                ),
              ),
            ],
          }
        : repProduct;
      const prices = group.map((row) => Number(row.price));
      const totalStock = group.reduce(
        (sum, row) => sum + Math.max(0, row.stock),
        0,
      );

      const swatchMap = new Map<string, string>();
      for (const row of group) {
        if (row.variantColor && /^#[0-9A-Fa-f]{6}$/.test(row.variantColor)) {
          const label = row.variant || row.variantColor;
          if (!swatchMap.has(row.variantColor.toLowerCase())) {
            swatchMap.set(row.variantColor.toLowerCase(), label);
          }
        }
        if (row.attributes) {
          for (const val of Object.values(row.attributes)) {
            if (typeof val === "string" && val.includes("|")) {
              const [label, hex] = val.split("|");
              if (
                hex &&
                /^#[0-9A-Fa-f]{6}$/.test(hex) &&
                !swatchMap.has(hex.toLowerCase())
              ) {
                swatchMap.set(hex.toLowerCase(), label || hex);
              }
            }
          }
        }
      }

      return {
        ...product,
        isFeatured: group.some((row) => row.isFeatured),
        catalogOptions: group.map((row) => {
          const attributes = Object.values(row.attributes ?? {});
          return {
            id: row.id,
            slug: row.slug,
            stock: row.stock,
            price: Number(row.price),
            imageUrl: row.imageUrl,
            terms: [row.sku, row.barcode, row.variant, ...attributes].filter(
              (term): term is string => !!term,
            ),
            colors: [
              row.variantColor,
              ...attributes.map((value) => value.split("|")[1]),
            ]
              .filter((hex): hex is string => !!hex)
              .map((hex) => hex.toLowerCase()),
          };
        }),
        variantCount: group.length,
        totalStock,
        minPrice: Math.min(...prices),
        maxPrice: Math.max(...prices),
        colorSwatches: [...swatchMap.entries()].map(([hex, name]) => ({
          hex,
          name,
        })),
      };
    });
  } catch (error) {
    console.error("Error al obtener productos para la tienda:", error);
    return [];
  }
}

/**
 * Obtiene las categorías activas con el conteo real de productos
 */
export async function getStoreCategories(): Promise<StoreCategory[]> {
  try {
    const [rawCats, rawProds] = await Promise.all([
      db.query.categories.findMany({
        where: (c, { eq }) => eq(c.isActive, true),
        orderBy: (c, { asc }) => [asc(c.name)],
      }),
      db.query.products.findMany({
        where: (p, { and, eq }) =>
          and(
            eq(p.isActive, true),
            eq(p.isArchived, false),
            eq(p.isVisibleWeb, true),
          ),
        columns: {
          categoryId: true,
          modelCode: true,
          id: true,
        },
      }),
    ]);

    // Calcular conteo por categoría
    const countsMap = new Map<number, Set<string>>();
    rawProds.forEach((p) => {
      if (p.categoryId) {
        const groupKeys = countsMap.get(p.categoryId) ?? new Set<string>();
        groupKeys.add(p.modelCode ? "model:" + p.modelCode : "product:" + p.id);
        countsMap.set(p.categoryId, groupKeys);
      }
    });

    return rawCats.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description || null,
      imageUrl: c.imageUrl || null,
      count: countsMap.get(c.id)?.size || 0,
    }));
  } catch (error) {
    console.error("Error al obtener categorías de la tienda:", error);
    return [];
  }
}

/**
 * Obtiene un producto individual por slug o ID
 */
export async function getStoreProductBySlug(
  slug: string,
): Promise<StoreProduct | null> {
  try {
    const p = await db.query.products.findFirst({
      where: (p, { eq, or }) =>
        or(
          eq(p.slug, slug),
          /^\d+$/.test(slug) && Number(slug) <= 2147483647
            ? eq(p.id, Number(slug))
            : undefined,
        ),
      with: { category: true, model: true, brand: true },
    });
    return p?.isActive && !p.isArchived && p.isVisibleWeb
      ? toStoreProduct(p)
      : null;
  } catch (error) {
    console.error("Error al buscar producto por slug:", error);
    return null;
  }
}

export async function getStoreVariants(
  modelCode: string,
): Promise<StoreProduct[]> {
  try {
    const rows = await db.query.products.findMany({
      where: and(
        eq(products.modelCode, modelCode),
        eq(products.isActive, true),
        eq(products.isArchived, false),
        eq(products.isVisibleWeb, true),
      ),
      with: { category: true, model: true, brand: true },
      orderBy: (p, { asc }) => [asc(p.variant), asc(p.id)],
    });
    const firstImage = rows.find((row) => row.imageUrl || row.images[0]);
    // Un modelo importado puede tener etiquetas anteriores a los atributos estructurados.
    // En ese caso el selector por etiqueta permite elegir también las variantes antiguas.
    const completeAttributes = rows.every(
      (row) => row.attributes && Object.keys(row.attributes).length > 0,
    );
    return rows.map((row) => {
      const variant = toStoreProduct(
        row,
        firstImage?.imageUrl || firstImage?.images[0],
      );
      return completeAttributes ? variant : { ...variant, attributes: null };
    });
  } catch (error) {
    console.error("Error al obtener variantes del producto:", error);
    return [];
  }
}

export async function getSavedOptions(): Promise<SavedOption[]> {
  const rows = await db.query.products.findMany({
    where: and(
      eq(products.isActive, true),
      eq(products.isArchived, false),
      eq(products.isVisibleWeb, true),
    ),
    columns: {
      id: true,
      slug: true,
      name: true,
      variant: true,
      price: true,
      stock: true,
      modelCode: true,
      imageUrl: true,
      images: true,
    },
    with: {
      model: { columns: { name: true, imageUrl: true, images: true } },
      category: { columns: { name: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.model?.name ?? row.name,
    variant: row.variant,
    price: Number(row.price),
    stock: row.stock,
    modelCode: row.modelCode,
    category: row.category ? { name: row.category.name } : null,
    imageUrl:
      row.imageUrl ||
      row.model?.imageUrl ||
      row.model?.images?.[0] ||
      row.images?.[0] ||
      DEFAULT_PRODUCT_IMAGE,
  }));
}
