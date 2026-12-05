/**
 * Normalised product shape used throughout the storefront.
 *
 * Both the static products.ts data AND the MySQL DB rows are converted to this
 * type before being passed to components, so UI components don't need to know
 * which backing store is in use.
 */

import type { PublicProductWithVariants } from "@/modules/catalog/repository";

export interface CatalogVariant {
  label: string;
  price: number;
  /** false = out of stock (admin override) */
  isAvailable: boolean;
  /** null = uncounted (always in stock); 0 = out of stock counted */
  stockQty: number | null;
}

export interface CatalogProduct {
  /** The DB auto-increment id (mirrors the legacy numeric id). */
  id: number;
  slug: string;
  name: string;
  description: string;
  /** Category slug — matches a category row in the categories table. */
  category: string;
  /** Resolved image URL or legacy relative path (/img/…). */
  image: string;
  variants: CatalogVariant[];
  isFeatured: boolean;
}

/** Convert a Drizzle DB row to CatalogProduct. */
export function dbProductToCatalog(p: PublicProductWithVariants): CatalogProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description ?? "",
    category: p.category_slug,
    image: p.image_url,
    variants: p.variants.map((v) => ({
      label: v.label,
      price: v.price,
      isAvailable: v.is_available,
      stockQty: v.stock_qty ?? null,
    })),
    isFeatured: p.is_featured,
  };
}
