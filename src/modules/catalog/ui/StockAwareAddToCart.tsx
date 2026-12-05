"use client";

/**
 * @deprecated Stock is now included in product page data (ISR).
 * Use <AddToCartForm product={product} /> directly.
 * This shim is kept for any remaining references.
 */
import AddToCartForm from "./AddToCartForm";
import type { CatalogProduct } from "@/modules/catalog/catalog";

export default function StockAwareAddToCart({ product }: { product: CatalogProduct }) {
  return <AddToCartForm product={product} />;
}
