/**
 * Per-store zone delivery + parent totals (Run 3).
 */
import type { DeliveryZone } from "@/shared/config/delivery";
import type { StoreGroup } from "@/modules/orders/split-cart";

export type StoreDeliveryRateRow = {
  storeId: number;
  zone: DeliveryZone;
  chargeBdt: number;
  freeDeliveryThresholdBdt: number;
};

export type ShipmentTotals = {
  storeId: number;
  shipmentIndex: number;
  merchandiseSubtotal: number;
  deliveryCharge: number;
};

export type MultiStoreTotals = {
  shipments: ShipmentTotals[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  shipmentCount: number;
};

/** Apply one store's free threshold only to that store's merchandise. */
export function resolveStoreDeliveryCharge(
  merchSubtotal: number,
  rate: { chargeBdt: number; freeDeliveryThresholdBdt: number } | null,
): number {
  if (!rate) {
    throw new Error("Store delivery rates are not configured for this zone.");
  }
  if (
    rate.freeDeliveryThresholdBdt > 0 &&
    merchSubtotal >= rate.freeDeliveryThresholdBdt
  ) {
    return 0;
  }
  return Math.max(0, Math.floor(rate.chargeBdt));
}

export function computeMultiStoreTotals(
  groups: StoreGroup[],
  zone: DeliveryZone,
  ratesByStore: Map<number, StoreDeliveryRateRow>,
): MultiStoreTotals {
  const shipments: ShipmentTotals[] = groups.map((g) => {
    const rate = ratesByStore.get(g.storeId) ?? null;
    const deliveryCharge = resolveStoreDeliveryCharge(g.merchandiseSubtotal, rate);
    return {
      storeId: g.storeId,
      shipmentIndex: g.shipmentIndex,
      merchandiseSubtotal: g.merchandiseSubtotal,
      deliveryCharge,
    };
  });
  const subtotal = shipments.reduce((s, x) => s + x.merchandiseSubtotal, 0);
  const deliveryCharge = shipments.reduce((s, x) => s + x.deliveryCharge, 0);
  return {
    shipments,
    subtotal,
    deliveryCharge,
    total: subtotal + deliveryCharge,
    shipmentCount: shipments.length,
  };
}
