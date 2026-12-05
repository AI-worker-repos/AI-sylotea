"use client";

import { useState, useEffect } from "react";
import { useCartStore } from "@/modules/cart/cart-store";
import { formatPrice } from "@/shared/lib/money";
import type { CatalogProduct } from "@/modules/catalog/catalog";

/**
 * Sticky bottom bar visible on mobile when user scrolls past the main
 * AddToCartForm. Shows the lowest price and a one-tap add button.
 */
export default function StickyAddToCart({ product }: { product: CatalogProduct }) {
  const [visible, setVisible] = useState(false);
  const [added, setAdded] = useState(false);
  const addLine = useCartStore((s) => s.addLine);

  useEffect(() => {
    const onScroll = () => {
      // Show sticky bar after user scrolls down 300px
      setVisible(window.scrollY > 300);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleAdd = () => {
    addLine(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: product.image,
        variantLabel: product.variants[0].label,
        price: product.variants[0].price,
        qty: 1,
      },
      { autoClose: true },
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e8eee4] bg-white px-4 py-3 shadow-lg lg:hidden">
      <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[var(--color-dark)]">{product.name}</p>
          <p className="text-xs text-gray-500">from {formatPrice(product.variants[0].price)}</p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className={`shrink-0 rounded-xl px-5 py-2.5 text-sm font-bold transition-colors ${
            added
              ? "bg-green-50 text-green-700 border border-green-200"
              : "bg-[var(--color-primary)] text-white hover:opacity-90"
          }`}
        >
          {added ? "✓ Added" : "Add to cart"}
        </button>
      </div>
    </div>
  );
}
