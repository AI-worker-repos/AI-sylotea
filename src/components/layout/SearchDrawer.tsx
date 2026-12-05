"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { formatPrice } from "@/shared/lib/money";
import type { NavCategory } from "@/components/layout/Header";

export interface SearchProduct {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: string;
  image: string;
  fromPrice: number;
}

function normalize(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, " ");
}

export default function SearchDrawer({
  open,
  onClose,
  categories = [],
  products = [],
}: {
  open: boolean;
  onClose: () => void;
  categories?: NavCategory[];
  products?: SearchProduct[];
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const q = normalize(query.trim());

  const matchedProducts = q.length >= 2
    ? products.filter((p) =>
        normalize(p.name).includes(q) ||
        normalize(p.description).includes(q) ||
        normalize(p.category).includes(q)
      ).slice(0, 8)
    : [];

  const matchedCategories = q.length >= 2
    ? categories.filter((c) =>
        normalize(c.label).includes(q) || normalize(c.description).includes(q)
      )
    : [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (matchedProducts.length === 1) {
      router.push(`/product/${matchedProducts[0].slug}`);
      onClose();
      return;
    }
    if (q.length >= 2) {
      router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
      onClose();
    }
  };

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        className="fixed inset-0 z-[200] bg-black/50"
        aria-label="Close search"
        onClick={onClose}
      />

      <div className="fixed inset-x-0 top-0 z-[210] bg-white shadow-xl">
        <div className="mx-auto max-w-[1320px] px-4 py-4 sm:px-6">
          <form onSubmit={handleSubmit} role="search">
            <div className="flex items-center gap-3">
              <svg className="h-5 w-5 shrink-0 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for tea, spices, honey…"
                className="flex-1 bg-transparent text-base text-[var(--color-dark)] outline-none placeholder:text-gray-400"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-[var(--color-light)]"
                aria-label="Close search"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </form>

          {q.length >= 2 && (
            <div className="max-h-[70vh] overflow-y-auto border-t border-[#e8eee4] pb-4 pt-3">
              {matchedCategories.length > 0 && (
                <div className="mb-3">
                  <p className="mb-1.5 px-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-gray-400">Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {matchedCategories.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/shop?category=${cat.slug}`}
                        onClick={onClose}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#e8eee4] bg-[var(--color-light)] px-3 py-1.5 text-sm font-semibold text-[var(--color-dark)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                      >
                        <span>{cat.emoji}</span>
                        {cat.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {matchedProducts.length > 0 ? (
                <div>
                  <p className="mb-1.5 px-1 text-[0.65rem] font-bold uppercase tracking-[0.14em] text-gray-400">Products</p>
                  <ul className="divide-y divide-[#e8eee4]">
                    {matchedProducts.map((p) => (
                      <li key={p.id}>
                        <Link
                          href={`/product/${p.slug}`}
                          onClick={onClose}
                          className="flex items-center gap-3 py-2.5 transition-colors hover:bg-[var(--color-light)]"
                        >
                          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-[var(--color-light)]">
                            <Image src={p.image} alt={p.name} fill className="object-cover" sizes="44px" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-[var(--color-dark)]">{p.name}</p>
                            <p className="text-xs text-[var(--color-primary)]">From {formatPrice(p.fromPrice)}</p>
                          </div>
                          <svg className="h-4 w-4 shrink-0 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="mt-4 text-center text-sm text-gray-500">
                  No products found for &ldquo;{query}&rdquo;
                </p>
              )}
            </div>
          )}

          {q.length < 2 && (
            <div className="border-t border-[#e8eee4] py-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">Browse categories</p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/shop?category=${cat.slug}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-1 rounded-full border border-[#e8eee4] px-3 py-1.5 text-sm font-medium text-gray-600 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    {cat.emoji} {cat.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
