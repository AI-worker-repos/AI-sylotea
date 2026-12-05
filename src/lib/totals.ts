/**
 * Shared order totals calculator.
 * Used by cart, drawer, OrderSummary, and the checkout form.
 */

import { computeDeliveryCharge, FREE_DELIVERY_THRESHOLD } from "@/shared/config/delivery";
import type { CartLine } from "@/modules/cart/cart-store";

export interface OrderTotals {
  subtotal: number;
  deliveryCharge: number;
  total: number;
  isFreeDelivery: boolean;
  /** How much more the customer needs to spend for free delivery. 0 when already free. */
  remainingForFreeDelivery: number;
}

/**
 * Compute all order totals.
 * If district/upazila is unknown (e.g. cart before checkout), uses the highest
 * possible standard delivery charge so the customer never sees a lower estimate.
 */
export function computeOrderTotals(
  lines: CartLine[],
  district = "",
  upazila = "",
): OrderTotals {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const deliveryCharge = district
    ? computeDeliveryCharge(district, upazila, subtotal)
    : subtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : 150; // show max estimate when zone unknown
  const isFreeDelivery = deliveryCharge === 0;
  const remainingForFreeDelivery = isFreeDelivery
    ? 0
    : Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);

  return {
    subtotal,
    deliveryCharge,
    total: subtotal + deliveryCharge,
    isFreeDelivery,
    remainingForFreeDelivery,
  };
}

/** Max quantity allowed per cart line */
export const MAX_LINE_QTY = 20;
/** Max number of distinct lines in cart */
export const MAX_CART_LINES = 15;
