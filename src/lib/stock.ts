/**
 * Shared stock-availability rule used by the storefront, admin, and checkout.
 *
 * Rules (single source of truth):
 *   isAvailable = false          → out of stock (admin override)
 *   isAvailable = true, qty null → in stock, uncounted (no deduction)
 *   isAvailable = true, qty > 0  → in stock, counted
 *   isAvailable = true, qty <= 0 → out of stock (counted stock exhausted)
 */
export interface VariantStockState {
  isAvailable: boolean;
  stockQty: number | null;
}

/**
 * DB-level shape used by server-side queries and the order API.
 * Uses snake_case to match the database column names directly.
 */
export interface DbVariantStockState {
  is_available: boolean;
  stock_qty: number | null;
}

/** Returns true if a variant is currently available for purchase. */
export function variantInStock(v: VariantStockState): boolean {
  if (!v.isAvailable) return false;
  if (v.stockQty === null) return true; // uncounted
  return v.stockQty > 0;
}

/**
 * Returns whether there is enough stock for the requested quantity.
 * Always returns true for uncounted variants (stockQty null).
 */
export function variantHasEnough(v: VariantStockState, qty: number): boolean {
  if (!v.isAvailable) return false;
  if (v.stockQty === null) return true; // uncounted
  return v.stockQty >= qty;
}

/** DB version — uses snake_case column names from the database. */
export function dbVariantHasEnough(v: DbVariantStockState, qty: number): boolean {
  if (!v.is_available) return false;
  if (v.stock_qty === null) return true; // uncounted
  return v.stock_qty >= qty;
}

/** Stock label for display. */
export function stockLabel(v: VariantStockState): "in_stock" | "out_of_stock" | "uncounted" {
  if (!variantInStock(v)) return "out_of_stock";
  if (v.stockQty === null) return "uncounted";
  return "in_stock";
}
