/** Format a price as ৳1,234 */
export function formatPrice(price: number): string {
  const n = typeof price === "number" ? price : Number(price);
  if (!Number.isFinite(n)) return "৳—";
  return "৳" + n.toLocaleString("en-BD");
}

/** Sum cart line totals */
export function cartTotal(
  lines: Array<{ price: number; qty: number }>
): number {
  return lines.reduce((acc, l) => acc + l.price * l.qty, 0);
}
