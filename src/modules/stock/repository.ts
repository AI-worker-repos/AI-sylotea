/**
 * Stock repository — variant availability and quantity helpers.
 */
import { db } from "@/shared/db/client";
import {
  products,
  product_variants,
} from "@/shared/db/schema";
import {
  eq,
  and,
  or,
  lte,
  inArray,
  asc,
  isNotNull,
} from "drizzle-orm";

/** Variants that are unavailable or have counted stock at/below threshold. */
export async function getLowStockItems(threshold = 5) {
  return db
    .select({
      product_id: product_variants.product_id,
      product_name: products.name,
      variant_label: product_variants.label,
      stock_qty: product_variants.stock_qty,
      is_available: product_variants.is_available,
    })
    .from(product_variants)
    .innerJoin(products, eq(products.id, product_variants.product_id))
    .where(
      or(
        eq(product_variants.is_available, false),
        and(isNotNull(product_variants.stock_qty), lte(product_variants.stock_qty, threshold)),
      )!,
    )
    .orderBy(asc(products.name), asc(product_variants.sort_order))
    .limit(25);
}

/* ─── Stock queries (reads from product_variants) ─────────────────── */

/**
 * Returns stock info for the given product IDs, read from product_variants.
 * Shape matches the old product_stock query for backward compatibility with
 * /api/stock route.
 */
export async function getStockForProducts(productIds: number[]) {
  if (productIds.length === 0) return [];
  const rows = await db
    .select({
      product_id: product_variants.product_id,
      variant_label: product_variants.label,
      is_available: product_variants.is_available,
      stock_qty: product_variants.stock_qty,
    })
    .from(product_variants)
    .where(inArray(product_variants.product_id, productIds));
  return rows;
}

/** Admin: get all variants with their stock columns. */
export async function getAllStock() {
  return db
    .select({
      product_id: product_variants.product_id,
      variant_label: product_variants.label,
      is_available: product_variants.is_available,
      stock_qty: product_variants.stock_qty,
    })
    .from(product_variants);
}

/** Admin: update stock columns on a single variant. */
export async function upsertStockRow(
  productId: number,
  variantLabel: string,
  stockQty: number | null,
  isAvailable: boolean,
): Promise<void> {
  await db
    .update(product_variants)
    .set({
      stock_qty: stockQty,
      is_available: isAvailable,
    })
    .where(
      and(
        eq(product_variants.product_id, productId),
        eq(product_variants.label, variantLabel),
      ),
    );
}
