/** Format a price as ৳1,234 */
export function formatPrice(price: number): string {
  return "৳" + price.toLocaleString("en-BD");
}

/** Sum cart line totals */
export function cartTotal(
  lines: Array<{ price: number; qty: number }>
): number {
  return lines.reduce((acc, l) => acc + l.price * l.qty, 0);
}
