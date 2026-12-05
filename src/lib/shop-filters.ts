/**
 * Pure helpers for the /shop listing page.
 * All functions are import-safe on both server and client.
 */

import type { CatalogProduct } from "@/modules/catalog/catalog";
import { variantInStock } from "@/modules/stock/stock";

/* ─── Filter types ──────────────────────────────────────────────── */

export type SortKey = "recommended" | "price-asc" | "price-desc" | "name-asc";

export interface ShopFilters {
  category: string; // "" = all
  q: string;        // "" = no text filter
  sort: SortKey;
  minPrice: number | null;
  maxPrice: number | null;
  inStock: boolean;
}

export const DEFAULT_FILTERS: ShopFilters = {
  category: "",
  q: "",
  sort: "recommended",
  minPrice: null,
  maxPrice: null,
  inStock: false,
};

/* ─── URL ↔ filter conversion ───────────────────────────────────── */

export function filtersFromSearchParams(
  params: Record<string, string | string[] | undefined>,
): ShopFilters {
  const str = (key: string) => {
    const v = params[key];
    return typeof v === "string" ? v.trim() : "";
  };

  const sort = str("sort");
  const validSort: SortKey =
    sort === "price-asc" || sort === "price-desc" || sort === "name-asc"
      ? sort
      : "recommended";

  const minRaw = parseFloat(str("min"));
  const maxRaw = parseFloat(str("max"));

  return {
    category: str("category"),
    q: str("q"),
    sort: validSort,
    minPrice: isNaN(minRaw) || minRaw <= 0 ? null : Math.floor(minRaw),
    maxPrice: isNaN(maxRaw) || maxRaw <= 0 ? null : Math.floor(maxRaw),
    inStock: str("inStock") === "1",
  };
}

export function filtersToSearchParams(filters: ShopFilters): URLSearchParams {
  const sp = new URLSearchParams();
  if (filters.category) sp.set("category", filters.category);
  if (filters.q) sp.set("q", filters.q);
  if (filters.sort !== "recommended") sp.set("sort", filters.sort);
  if (filters.minPrice !== null) sp.set("min", String(filters.minPrice));
  if (filters.maxPrice !== null) sp.set("max", String(filters.maxPrice));
  if (filters.inStock) sp.set("inStock", "1");
  return sp;
}

/* ─── Price helpers ─────────────────────────────────────────────── */

/** Lowest variant price for a product (used as the "from" price on cards). */
export function lowestPrice(product: CatalogProduct): number {
  if (product.variants.length === 0) return 0;
  return Math.min(...product.variants.map((v) => v.price));
}

/** Whether any variant is available for purchase. */
export function anyInStock(product: CatalogProduct): boolean {
  return product.variants.some(variantInStock);
}

/* ─── Filter + sort ─────────────────────────────────────────────── */

export function applyFilters(
  products: CatalogProduct[],
  filters: ShopFilters,
): CatalogProduct[] {
  let result = products;

  // Category
  if (filters.category) {
    result = result.filter((p) => p.category === filters.category);
  }

  // Text search (name + description, case-insensitive)
  if (filters.q) {
    const q = filters.q.toLowerCase();
    result = result.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    );
  }

  // In-stock
  if (filters.inStock) {
    result = result.filter(anyInStock);
  }

  // Price range — based on lowest variant price
  if (filters.minPrice !== null) {
    const min = filters.minPrice;
    result = result.filter((p) => lowestPrice(p) >= min);
  }
  if (filters.maxPrice !== null) {
    const max = filters.maxPrice;
    result = result.filter((p) => lowestPrice(p) <= max);
  }

  // Sort
  if (filters.sort === "price-asc") {
    result = [...result].sort((a, b) => lowestPrice(a) - lowestPrice(b));
  } else if (filters.sort === "price-desc") {
    result = [...result].sort((a, b) => lowestPrice(b) - lowestPrice(a));
  } else if (filters.sort === "name-asc") {
    result = [...result].sort((a, b) => a.name.localeCompare(b.name));
  }
  // "recommended" keeps the catalog sort_order which comes from getAllProducts()

  return result;
}

/** Returns true when all filters are at their defaults. */
export function isDefaultFilters(f: ShopFilters): boolean {
  return (
    f.category === "" &&
    f.q === "" &&
    f.sort === "recommended" &&
    f.minPrice === null &&
    f.maxPrice === null &&
    !f.inStock
  );
}
