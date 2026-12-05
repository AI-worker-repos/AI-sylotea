"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import type { CatalogProduct } from "@/modules/catalog/catalog";
import type { Category } from "@/shared/db/schema";
import {
  applyFilters,
  filtersFromSearchParams,
  filtersToSearchParams,
  isDefaultFilters,
  type ShopFilters,
  type SortKey,
} from "@/modules/catalog/shop-filters";
import ProductVariantPicker from "@/modules/catalog/ui/ProductVariantPicker";

interface Props {
  products: CatalogProduct[];
  categories: Pick<Category, "slug" | "label" | "emoji">[];
}

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Name A–Z" },
];

export default function ProductListing({ products, categories }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  /* ── Derive current filters from URL ──────────────────────────── */
  const filters = useMemo<ShopFilters>(() => {
    const raw: Record<string, string | undefined> = {};
    searchParams.forEach((val, key) => { raw[key] = val; });
    return filtersFromSearchParams(raw);
  }, [searchParams]);

  /* ── Local state for controlled inputs (before debounce) ──────── */
  const [localQ, setLocalQ] = useState(filters.q);
  const [localMin, setLocalMin] = useState(filters.minPrice !== null ? String(filters.minPrice) : "");
  const [localMax, setLocalMax] = useState(filters.maxPrice !== null ? String(filters.maxPrice) : "");

  // Sync local fields when URL changes (e.g. back/forward)
  useEffect(() => {
    setLocalQ(filters.q);
    setLocalMin(filters.minPrice !== null ? String(filters.minPrice) : "");
    setLocalMax(filters.maxPrice !== null ? String(filters.maxPrice) : "");
  }, [filters.q, filters.minPrice, filters.maxPrice]);

  /* ── Push filter change to URL ────────────────────────────────── */
  const pushFilters = useCallback(
    (patch: Partial<ShopFilters>) => {
      const next = { ...filters, ...patch };
      const sp = filtersToSearchParams(next);
      const qs = sp.toString();
      router.push(qs ? `/shop?${qs}` : "/shop", { scroll: false });
    },
    [filters, router],
  );

  /* ── Debounced push for text / price inputs ───────────────────── */
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debouncePush = useCallback(
    (patch: Partial<ShopFilters>, ms = 400) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => pushFilters(patch), ms);
    },
    [pushFilters],
  );

  /* ── Filtered products ────────────────────────────────────────── */
  const filtered = useMemo(
    () => applyFilters(products, filters),
    [products, filters],
  );

  const hasFilters = !isDefaultFilters(filters);

  /* ── Price range for the current category (for hints) ─────────── */
  const baseProducts = filters.category
    ? products.filter((p) => p.category === filters.category)
    : products;
  const allPrices = baseProducts.flatMap((p) => p.variants.map((v) => v.price));
  const catalogMin = allPrices.length ? Math.min(...allPrices) : 0;
  const catalogMax = allPrices.length ? Math.max(...allPrices) : 0;

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
      {/* ── Filter bar ─────────────────────────────────────────── */}
      <div className="mb-8 space-y-4">
        {/* Category chips — scroll on mobile */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button
            type="button"
            onClick={() => pushFilters({ category: "" })}
            className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              filters.category === ""
                ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                : "border-[#e8eee4] text-gray-600 hover:border-[var(--color-primary)]"
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => pushFilters({ category: cat.slug })}
              className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filters.category === cat.slug
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white"
                  : "border-[#e8eee4] text-gray-600 hover:border-[var(--color-primary)]"
              }`}
            >
              {cat.emoji} {cat.label}
            </button>
          ))}
        </div>

        {/* Search, sort, price, stock — second row */}
        <div className="flex flex-wrap gap-3 items-end">
          {/* Search */}
          <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-400">
              <svg width={16} height={16} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="search"
              placeholder="Search products…"
              value={localQ}
              onChange={(e) => {
                setLocalQ(e.target.value);
                debouncePush({ q: e.target.value });
              }}
              className="w-full rounded-xl border border-[#e8eee4] bg-white py-2 pl-8 pr-3 text-sm text-[var(--color-dark)] outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
            />
          </div>

          {/* Sort */}
          <select
            value={filters.sort}
            onChange={(e) => pushFilters({ sort: e.target.value as SortKey })}
            className="rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm text-[var(--color-dark)] outline-none focus:border-[var(--color-primary)]"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>

          {/* Price range */}
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              placeholder={`Min ৳${catalogMin}`}
              value={localMin}
              min={0}
              onChange={(e) => {
                setLocalMin(e.target.value);
                const v = parseFloat(e.target.value);
                debouncePush({ minPrice: isNaN(v) || v <= 0 ? null : Math.floor(v) });
              }}
              className="w-28 rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm text-[var(--color-dark)] outline-none focus:border-[var(--color-primary)]"
            />
            <span className="text-xs text-gray-400">–</span>
            <input
              type="number"
              placeholder={`Max ৳${catalogMax}`}
              value={localMax}
              min={0}
              onChange={(e) => {
                setLocalMax(e.target.value);
                const v = parseFloat(e.target.value);
                debouncePush({ maxPrice: isNaN(v) || v <= 0 ? null : Math.floor(v) });
              }}
              className="w-28 rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm text-[var(--color-dark)] outline-none focus:border-[var(--color-primary)]"
            />
          </div>

          {/* In stock toggle */}
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm select-none">
            <input
              type="checkbox"
              checked={filters.inStock}
              onChange={(e) => pushFilters({ inStock: e.target.checked })}
              className="accent-[var(--color-primary)]"
            />
            <span className="text-gray-600">In stock</span>
          </label>

          {/* Clear all filters */}
          {hasFilters && (
            <button
              type="button"
              onClick={() => router.push("/shop", { scroll: false })}
              className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 transition-colors hover:bg-red-100"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Result count */}
        <p className="text-sm text-gray-500">
          {filtered.length}{" "}
          {filtered.length === 1 ? "product" : "products"}
          {hasFilters && (
            <span className="ml-1">
              {filters.category
                ? ` in ${categories.find((c) => c.slug === filters.category)?.label ?? filters.category}`
                : ""}
              {filters.q ? ` matching "${filters.q}"` : ""}
            </span>
          )}
        </p>
      </div>

      {/* ── Product grid ───────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <svg width={48} height={48} fill="none" viewBox="0 0 24 24" stroke="currentColor" className="mb-4 text-gray-300" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0H4" />
          </svg>
          <p className="text-lg font-semibold text-gray-400">No products found</p>
          <p className="mt-1 text-sm text-gray-400">Try changing your filters</p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => router.push("/shop", { scroll: false })}
              className="btn-pill-primary mt-6"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Product card (same layout as category pages) ─────────────── */
function ProductCard({ product }: { product: CatalogProduct }) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-[#e8eee4] bg-white transition-shadow hover:shadow-md">
      {/* Image */}
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-[var(--color-light)]"
      >
        <Image
          src={product.image}
          alt={product.name}
          fill
          className="object-cover object-center transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 400px"
        />
      </Link>

      {/* Info */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h2 className="font-bold text-[var(--color-dark)] transition-colors group-hover:text-[var(--color-primary)]">
          <Link href={`/product/${product.slug}`}>{product.name}</Link>
        </h2>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-500">
          {product.description}
        </p>

        {/* Interactive variant picker */}
        <ProductVariantPicker product={product} />
      </div>
    </div>
  );
}
