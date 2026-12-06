/**
 * Parent order status derived from shipment statuses (Run 3 / locked §13.12).
 */
import type { OrderStatus } from "@/shared/db/schema";

const STATUS_RANK: Record<OrderStatus, number> = {
  pending: 1,
  confirmed: 2,
  processing: 3,
  shipped: 4,
  delivered: 5,
  cancelled: 0,
};

/**
 * Derive parent status from shipments:
 * - all cancelled → cancelled
 * - all terminal with ≥1 delivered → delivered
 * - otherwise → least-progressed non-cancelled shipment status
 */
export function rollupParentStatus(
  shipmentStatuses: OrderStatus[],
): OrderStatus | null {
  if (shipmentStatuses.length === 0) return null;
  const allCancelled = shipmentStatuses.every((s) => s === "cancelled");
  if (allCancelled) return "cancelled";
  const terminal = shipmentStatuses.every(
    (s) => s === "delivered" || s === "cancelled",
  );
  const anyDelivered = shipmentStatuses.some((s) => s === "delivered");
  if (terminal && anyDelivered) return "delivered";

  const active = shipmentStatuses.filter((s) => s !== "cancelled");
  let least: OrderStatus = active[0];
  for (const s of active) {
    if (STATUS_RANK[s] < STATUS_RANK[least]) least = s;
  }
  return least;
}

/** Prefer live shipment rollup over a possibly-stale parent column. */
export function customerFacingOrderStatus(
  parentStatus: OrderStatus,
  shipmentStatuses: OrderStatus[],
): OrderStatus {
  return rollupParentStatus(shipmentStatuses) ?? parentStatus;
}
