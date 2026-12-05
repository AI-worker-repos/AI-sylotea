/**
 * Public checkout delivery quote — summed charges, no store ids (Run 3).
 */
import { getDeliveryZone } from "@/shared/config/delivery";
import {
  getVariantPricingBySlugs,
} from "@/modules/catalog/repository";
import { splitCartByStore } from "@/modules/orders/split-cart";
import {
  computeMultiStoreTotals,
  type StoreDeliveryRateRow,
} from "@/modules/orders/multi-store-totals";
import {
  getStoreRateForZone,
  hasCompleteDeliveryRates,
} from "@/modules/orders/delivery-rates";
import { hasAcceptedCommission } from "@/modules/admin/commissions/channel-gate";

export type DeliveryQuoteLine = {
  slug: string;
  variantLabel: string;
  qty: number;
};

export type DeliveryQuoteResult =
  | {
      ok: true;
      zone: string;
      subtotal: number;
      deliveryCharge: number;
      total: number;
      shipmentCount: number;
      shipments: Array<{
        shipmentIndex: number;
        merchandiseSubtotal: number;
        deliveryCharge: number;
      }>;
    }
  | { ok: false; status: number; error: string };

export async function quoteDelivery(input: {
  district: string;
  upazila: string;
  lines: DeliveryQuoteLine[];
}): Promise<DeliveryQuoteResult> {
  if (!input.district || !input.upazila || input.lines.length === 0) {
    return { ok: false, status: 400, error: "District, upazila, and lines are required." };
  }

  const slugs = input.lines.map((l) => l.slug).filter(Boolean);
  let pricing;
  try {
    pricing = await getVariantPricingBySlugs(slugs);
  } catch {
    return { ok: false, status: 503, error: "Catalog unavailable." };
  }

  const priced = [];
  for (const line of input.lines) {
    const entry = pricing.get(line.slug);
    if (!entry) {
      return { ok: false, status: 400, error: "One or more products are unavailable." };
    }
    const variant = entry.variants.find((v) => v.label === line.variantLabel);
    if (!variant) {
      return { ok: false, status: 400, error: "Invalid product size selected." };
    }
    priced.push({
      productId: entry.productId,
      name: line.slug,
      variantLabel: variant.label,
      price: variant.price,
      qty: Math.max(1, Math.floor(line.qty)),
      ownerStoreId: entry.ownerStoreId,
    });
  }

  const groups = splitCartByStore(priced);
  const zone = getDeliveryZone(input.district, input.upazila);
  const ratesByStore = new Map<number, StoreDeliveryRateRow>();

  for (const g of groups) {
    if (!(await hasAcceptedCommission(g.storeId, "online"))) {
      return {
        ok: false,
        status: 403,
        error: "One or more items cannot be sold online right now.",
      };
    }
    if (!(await hasCompleteDeliveryRates(g.storeId))) {
      return {
        ok: false,
        status: 503,
        error: "Delivery is not configured for one or more items.",
      };
    }
    const rate = await getStoreRateForZone(g.storeId, zone);
    if (!rate) {
      return {
        ok: false,
        status: 503,
        error: "Delivery is not configured for one or more items.",
      };
    }
    ratesByStore.set(g.storeId, {
      storeId: g.storeId,
      zone,
      chargeBdt: rate.charge_bdt,
      freeDeliveryThresholdBdt: rate.free_delivery_threshold_bdt,
    });
  }

  try {
    const totals = computeMultiStoreTotals(groups, zone, ratesByStore);
    return {
      ok: true,
      zone,
      subtotal: totals.subtotal,
      deliveryCharge: totals.deliveryCharge,
      total: totals.total,
      shipmentCount: totals.shipmentCount,
      shipments: totals.shipments.map((s) => ({
        shipmentIndex: s.shipmentIndex,
        merchandiseSubtotal: s.merchandiseSubtotal,
        deliveryCharge: s.deliveryCharge,
      })),
    };
  } catch {
    return { ok: false, status: 503, error: "Could not compute delivery." };
  }
}
