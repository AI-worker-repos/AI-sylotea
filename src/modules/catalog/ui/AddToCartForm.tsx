"use client";

import { useState } from "react";
import Link from "next/link";
import { useCartStore } from "@/modules/cart/cart-store";
import { formatPrice } from "@/shared/lib/money";
import type { CatalogProduct, CatalogVariant } from "@/modules/catalog/catalog";
import { variantInStock } from "@/modules/stock/stock";

export default function AddToCartForm({
  product,
}: {
  product: CatalogProduct;
}) {
  const [selectedVariant, setSelectedVariant] = useState<CatalogVariant>(product.variants[0]);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const addLine = useCartStore((s) => s.addLine);

  // Stock is now in the variant data (served from ISR page data, refreshed every 60s)
  const isOutOfStock = !variantInStock(selectedVariant);

  const handleAdd = () => {
    addLine(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        variantLabel: selectedVariant.label,
        price: selectedVariant.price,
        qty,
      },
      { autoClose: true },
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2200);
  };

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-500">Price</p>
        <p className="mt-1 text-3xl font-bold leading-none text-[var(--color-primary)] sm:text-4xl">
          {formatPrice(selectedVariant.price)}
        </p>
        <p className="mt-2 text-sm text-gray-500">
          {qty > 1 ? (
            <>
              {qty} × {formatPrice(selectedVariant.price)} ={" "}
              <strong className="text-[var(--color-dark)]">
                {formatPrice(selectedVariant.price * qty)}
              </strong>
            </>
          ) : (
            <>for {selectedVariant.label}</>
          )}
        </p>
      </div>

      <div>
        <p className="mb-2 text-sm font-semibold text-[var(--color-dark)]">Pack size</p>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {product.variants.map((v) => {
            const active = selectedVariant.label === v.label;
            const vOutOfStock = !variantInStock(v);
            return (
              <button
                key={v.label}
                type="button"
                onClick={() => setSelectedVariant(v)}
                aria-pressed={active}
                className={`relative rounded-xl border-2 px-2 py-3 text-center transition-colors ${
                  vOutOfStock
                    ? "border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed"
                    : active
                      ? "border-[var(--color-primary)] bg-[var(--color-light)] text-[var(--color-dark)]"
                      : "border-gray-200 bg-white text-[var(--color-dark)] hover:border-[var(--color-primary)]"
                }`}
              >
                <span className="block text-sm font-bold sm:text-base">{v.label}</span>
                <span className="mt-0.5 block text-[0.7rem] font-medium text-gray-500 sm:text-xs">
                  {vOutOfStock ? "স্টক নেই" : formatPrice(v.price)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-semibold text-[var(--color-dark)]">Quantity</p>
          <div className="inline-flex items-center gap-3 rounded-full border border-gray-200 px-2 py-1.5">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="qty-btn"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="min-w-[2ch] text-center text-lg font-bold">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              className="qty-btn"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={isOutOfStock}
          aria-disabled={isOutOfStock}
          className={
            isOutOfStock
              ? "btn-pill-primary add-to-cart-btn opacity-50 cursor-not-allowed"
              : added
                ? "btn-pill-primary add-to-cart-btn is-added"
                : "btn-pill-primary add-to-cart-btn"
          }
        >
          <span className="add-to-cart-inner">
            <svg width={20} height={20} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            <span>
              {isOutOfStock ? "Out of Stock" : added ? "Added to cart" : "Add to cart"}
            </span>
          </span>
        </button>
      </div>

      <Link
        href="/cart"
        className="inline-flex text-sm font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
      >
        View cart
      </Link>
    </div>
  );
}
