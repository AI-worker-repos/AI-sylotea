"use client";

import { useState } from "react";
import Link from "next/link";
import { useCartStore } from "@/modules/cart/cart-store";
import { formatPrice } from "@/shared/lib/money";
import type { CatalogProduct } from "@/modules/catalog/catalog";
import { variantInStock } from "@/modules/stock/stock";

export default function ProductVariantPicker({ product }: { product: CatalogProduct }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [added, setAdded] = useState(false);
  const addLine = useCartStore((s) => s.addLine);

  const selected = product.variants[selectedIdx];
  const isOutOfStock = !variantInStock(selected);

  // Find first available variant to show as default if selected is OOS
  const firstAvailableIdx = product.variants.findIndex(variantInStock);
  const anyAvailable = firstAvailableIdx >= 0;

  const handleAdd = () => {
    if (isOutOfStock) return;
    addLine(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        variantLabel: selected.label,
        price: selected.price,
        qty: 1,
      },
      { autoClose: true },
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="mt-3 flex flex-col gap-3">
      {/* Dynamic price + stock status */}
      <div className="flex items-baseline gap-2">
        <span className="text-lg font-bold text-[var(--color-primary)]">
          {formatPrice(selected.price)}
        </span>
        {selectedIdx !== 0 && (
          <span className="text-xs text-gray-400 line-through">
            {formatPrice(product.variants[0].price)}
          </span>
        )}
        <span className="text-xs text-gray-400">{selected.label}</span>
        {/* Stock badge on card */}
        {!anyAvailable && (
          <span className="ml-auto rounded-full bg-red-50 px-2 py-0.5 text-[0.65rem] font-semibold text-red-600">
            Out of stock
          </span>
        )}
      </div>

      {/* Variant pills */}
      {product.variants.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Select size / weight">
          {product.variants.map((v, i) => {
            const isActive = i === selectedIdx;
            const vOos = !variantInStock(v);
            return (
              <button
                key={v.label}
                type="button"
                onClick={() => setSelectedIdx(i)}
                aria-pressed={isActive}
                disabled={vOos}
                className={[
                  "relative flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all",
                  vOos
                    ? "border-gray-100 bg-gray-50 text-gray-400 line-through cursor-not-allowed"
                    : isActive
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-sm"
                      : "border-[#e8eee4] bg-[var(--color-light)] text-gray-500 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]",
                ].join(" ")}
              >
                {isActive && !vOos && (
                  <svg
                    width={10}
                    height={10}
                    viewBox="0 0 10 10"
                    fill="none"
                    className="shrink-0"
                    aria-hidden="true"
                  >
                    <path
                      d="M1.5 5l2.5 2.5 4.5-4"
                      stroke="white"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                {v.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2">
        <Link
          href={`/product/${product.slug}`}
          className="flex-1 rounded-xl border border-[#e8eee4] py-2 text-center text-sm font-semibold text-[var(--color-dark)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
        >
          View
        </Link>
        <button
          type="button"
          onClick={handleAdd}
          disabled={isOutOfStock}
          aria-disabled={isOutOfStock}
          className={`flex-1 rounded-xl py-2 text-sm font-semibold transition-colors ${
            isOutOfStock
              ? "cursor-not-allowed bg-gray-100 text-gray-400"
              : added
                ? "border border-green-200 bg-green-50 text-green-700"
                : "bg-[var(--color-primary)] text-white hover:opacity-90"
          }`}
        >
          {isOutOfStock ? "Out of stock" : added ? "✓ Added" : "Add to cart"}
        </button>
      </div>
    </div>
  );
}
