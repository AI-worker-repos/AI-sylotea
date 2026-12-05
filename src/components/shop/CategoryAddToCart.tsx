"use client";

import { useState } from "react";
import { useCartStore } from "@/modules/cart/cart-store";
import type { Product } from "@/modules/catalog/seed/products";

export default function CategoryAddToCart({ product }: { product: Product }) {
  const [added, setAdded] = useState(false);
  const addLine = useCartStore((s) => s.addLine);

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

  return (
    <button
      type="button"
      onClick={handleAdd}
      className={`flex-1 rounded-xl py-2 text-sm font-semibold transition-colors ${
        added
          ? "bg-green-50 text-green-700 border border-green-200"
          : "bg-[var(--color-primary)] text-white hover:opacity-90"
      }`}
    >
      {added ? "✓ Added" : "Add to cart"}
    </button>
  );
}
