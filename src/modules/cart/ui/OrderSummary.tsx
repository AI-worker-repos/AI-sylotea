import { formatPrice } from "@/shared/lib/money";
import { FREE_DELIVERY_THRESHOLD } from "@/shared/config/delivery";
import type { CartLine } from "@/modules/cart/cart-store";

export default function OrderSummary({
  lines,
  subtotal,
  deliveryCharge,
  total,
  children,
}: {
  lines: CartLine[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  children?: React.ReactNode;
}) {
  const itemCount = lines.reduce((sum, line) => sum + line.qty, 0);
  const isFreeDelivery = deliveryCharge === 0;
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  return (
    <aside className="h-fit rounded-2xl border border-[#e8eee4] bg-[var(--color-light)] p-5 sm:p-6 lg:sticky lg:top-24">
      <h2 className="text-xl font-bold text-[var(--color-dark)]">Order summary</h2>
      <p className="mt-1 text-sm text-gray-500">
        {itemCount} {itemCount === 1 ? "item" : "items"}
      </p>

      <ul className="mt-5 space-y-3 border-t border-[#d5ddd0] pt-5">
        {lines.map((line) => (
          <li key={`${line.productId}-${line.variantLabel}`} className="flex items-start justify-between gap-3 text-sm">
            <span className="min-w-0 text-gray-600">
              <span className="block truncate font-medium text-[var(--color-dark)]">{line.name}</span>
              <span className="text-xs text-gray-500">
                {line.variantLabel} × {line.qty}
              </span>
            </span>
            <span className="shrink-0 font-semibold text-[var(--color-dark)]">
              {formatPrice(line.price * line.qty)}
            </span>
          </li>
        ))}
      </ul>

      {/* Subtotal + delivery + total */}
      <div className="mt-4 space-y-2 border-t border-[#d5ddd0] pt-4 text-sm">
        <div className="flex items-center justify-between text-gray-600">
          <span>Subtotal</span>
          <span className="font-semibold text-[var(--color-dark)]">{formatPrice(subtotal)}</span>
        </div>
        <div className="flex items-center justify-between text-gray-600">
          <span>Delivery</span>
          <span className={`font-semibold ${isFreeDelivery ? "text-green-600" : "text-[var(--color-dark)]"}`}>
            {isFreeDelivery ? "FREE" : formatPrice(deliveryCharge)}
          </span>
        </div>
        {!isFreeDelivery && remaining > 0 && (
          <p className="text-xs text-[var(--color-primary)]">
            Add {formatPrice(remaining)} more for free delivery
          </p>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[#d5ddd0] pt-3">
        <span className="font-bold text-[var(--color-dark)]">Total</span>
        <span className="text-xl font-bold text-[var(--color-primary)]">{formatPrice(total)}</span>
      </div>

      {/* COD note */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2">
        <svg className="h-4 w-4 shrink-0 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        <p className="text-xs font-semibold text-green-700">Cash on Delivery — pay when you receive</p>
      </div>

      <p className="mt-2 text-xs leading-5 text-gray-500">
        Delivery charge is confirmed at checkout based on your district.
      </p>

      {children && <div className="mt-5 space-y-3">{children}</div>}
    </aside>
  );
}
