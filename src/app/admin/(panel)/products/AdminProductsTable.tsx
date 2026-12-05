"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatPrice } from "@/shared/lib/money";

export interface AdminProductRow {
  id: number;
  slug: string;
  name: string;
  category_slug: string;
  image_url: string;
  is_active: boolean;
  is_featured: boolean;
  publish_state?: string;
  variant_count: number;
  from_price: number;
  store_name?: string;
}

interface CategoryOption {
  slug: string;
  label: string;
}

interface Props {
  products: AdminProductRow[];
  categories: CategoryOption[];
  readOnly?: boolean;
}

type StatusFilter = "all" | "active" | "hidden";
type FeaturedFilter = "all" | "featured" | "not-featured";

export default function AdminProductsTable({ products, categories, readOnly = false }: Props) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [featured, setFeatured] = useState<FeaturedFilter>("all");

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return products.filter((p) => {
      if (category && p.category_slug !== category) return false;
      if (status === "active" && !p.is_active) return false;
      if (status === "hidden" && p.is_active) return false;
      if (featured === "featured" && !p.is_featured) return false;
      if (featured === "not-featured" && p.is_featured) return false;
      if (query) {
        const hay = `${p.name} ${p.slug}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [products, q, category, status, featured]);

  const categoryMap = Object.fromEntries(categories.map((c) => [c.slug, c.label]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search name or slug…"
          className="min-w-[180px] flex-1 rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.label}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
          className="rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
        >
          <option value="all">All visibility</option>
          <option value="active">Active</option>
          <option value="hidden">Hidden</option>
        </select>
        <select
          value={featured}
          onChange={(e) => setFeatured(e.target.value as FeaturedFilter)}
          className="rounded-xl border border-[#e8eee4] bg-white px-3 py-2 text-sm outline-none focus:border-[var(--color-primary)]"
        >
          <option value="all">All featured</option>
          <option value="featured">Featured only</option>
          <option value="not-featured">Not featured</option>
        </select>
      </div>

      <p className="text-sm text-gray-500">
        {filtered.length} of {products.length} product{products.length !== 1 ? "s" : ""}
      </p>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#e8eee4] bg-white px-6 py-12 text-center text-sm text-gray-400">
          No products match these filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#e8eee4] bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#e8eee4] text-left text-xs font-semibold uppercase tracking-wide text-gray-400">
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3 hidden sm:table-cell">Category</th>
                <th className="px-4 py-3 hidden md:table-cell">Variants</th>
                <th className="px-4 py-3 hidden lg:table-cell">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => {
                const catLabel = categoryMap[p.category_slug] ?? p.category_slug;
                return (
                  <tr
                    key={p.id}
                    className="border-b border-[#e8eee4] last:border-0 hover:bg-[var(--color-light)] transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-[var(--color-light)]">
                          {p.image_url ? (
                            <Image
                              src={p.image_url}
                              alt={p.name}
                              fill
                              className="object-cover"
                              sizes="40px"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[var(--color-dark)]">{p.name}</p>
                          <p className="text-xs text-gray-400">{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden sm:table-cell">
                      <span className="rounded-full bg-[var(--color-light)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">
                        {catLabel}
                      </span>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-gray-600">
                      {p.variant_count} variant{p.variant_count !== 1 ? "s" : ""}
                      {p.from_price > 0 && (
                        <span className="ml-1.5 text-xs text-gray-400">
                          from {formatPrice(p.from_price)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-block h-2 w-2 rounded-full ${p.publish_state === "live" || p.is_active ? "bg-green-500" : "bg-gray-300"}`}
                        />
                        <span
                          className={
                            p.publish_state === "live" || p.is_active
                              ? "text-green-700"
                              : "text-gray-400"
                          }
                        >
                          {p.publish_state
                            ? p.publish_state.replace(/_/g, " ")
                            : p.is_active
                              ? "Active"
                              : "Hidden"}
                        </span>
                        {p.is_featured && (
                          <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                            Featured
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {p.store_name ? (
                          <span className="text-xs text-gray-400">{p.store_name}</span>
                        ) : null}
                        {!readOnly && (
                          <Link
                            href={`/admin/stock`}
                            className="text-xs text-gray-400 hover:text-[var(--color-primary)] transition-colors"
                            title="Stock"
                          >
                            Stock
                          </Link>
                        )}
                        <Link
                          href={`/product/${p.slug}`}
                          target="_blank"
                          className="text-xs text-gray-400 hover:text-[var(--color-primary)] transition-colors"
                          title="View on site"
                        >
                          ↗
                        </Link>
                        {!readOnly && (
                          <Link
                            href={`/admin/products/${p.id}`}
                            className="rounded-lg border border-[#e8eee4] px-3 py-1 text-xs font-semibold text-[var(--color-dark)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
                          >
                            Edit
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
