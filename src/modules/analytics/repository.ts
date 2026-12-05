/**
 * Analytics queries — delivered shipments only (Run 5 / locked §13.4).
 */
import { db } from "@/shared/db/client";
import {
  order_shipments,
  order_lines,
  return_requests,
  stores,
  products,
} from "@/shared/db/schema";
import type { SaleChannel } from "@/shared/db/schema";
import { and, eq, inArray, isNull, sql, desc, count } from "drizzle-orm";
import {
  foldShipmentTotals,
  unsettledDebtBdt,
  emptyChannelTotals,
  type ChannelTotals,
  type AggregateInput,
} from "@/modules/analytics/metrics";
import { startOfBdMonthSql } from "@/modules/analytics/date-range";

export type AnalyticsFilter = {
  storeId?: number | null;
  channel?: SaleChannel;
  fromSql?: string | null;
  toSql?: string | null;
};

type ShipmentAggRow = {
  id: number;
  store_id: number;
  sale_channel: SaleChannel;
  commission_base: number;
  platform_share: number;
  manager_net: number;
  commission_settled_at: Date | null;
  updated_at: Date;
};

async function loadDeliveredShipments(
  filter: AnalyticsFilter,
): Promise<ShipmentAggRow[]> {
  const conditions = [eq(order_shipments.status, "delivered")];
  if (filter.storeId) {
    conditions.push(eq(order_shipments.store_id, filter.storeId));
  }
  if (filter.channel) {
    conditions.push(eq(order_shipments.sale_channel, filter.channel));
  }
  // Prefer updated_at for “completed in range” (delivered transition / offline insert).
  // Compare timezone-naive MySQL DATETIME to Dhaka wall-clock SQL strings.
  if (filter.fromSql) {
    conditions.push(sql`${order_shipments.updated_at} >= ${filter.fromSql}`);
  }
  if (filter.toSql) {
    conditions.push(sql`${order_shipments.updated_at} <= ${filter.toSql}`);
  }

  return db
    .select({
      id: order_shipments.id,
      store_id: order_shipments.store_id,
      sale_channel: order_shipments.sale_channel,
      commission_base: order_shipments.commission_base,
      platform_share: order_shipments.platform_share,
      manager_net: order_shipments.manager_net,
      commission_settled_at: order_shipments.commission_settled_at,
      updated_at: order_shipments.updated_at,
    })
    .from(order_shipments)
    .where(and(...conditions));
}

async function loadReversalsByShipment(
  shipmentIds: number[],
): Promise<Map<number, { platform: number; manager: number }>> {
  const map = new Map<number, { platform: number; manager: number }>();
  if (shipmentIds.length === 0) return map;

  const rows = await db
    .select({
      shipment_id: return_requests.shipment_id,
      platform: sql<number>`cast(coalesce(sum(${return_requests.platform_share_reversed}), 0) as unsigned)`,
      manager: sql<number>`cast(coalesce(sum(${return_requests.manager_net_reversed}), 0) as unsigned)`,
    })
    .from(return_requests)
    .where(
      and(
        inArray(return_requests.shipment_id, shipmentIds),
        eq(return_requests.status, "refunded"),
      ),
    )
    .groupBy(return_requests.shipment_id);

  for (const r of rows) {
    map.set(r.shipment_id, {
      platform: Number(r.platform) || 0,
      manager: Number(r.manager) || 0,
    });
  }
  return map;
}

function toAggregateInputs(
  shipments: ShipmentAggRow[],
  reversals: Map<number, { platform: number; manager: number }>,
): AggregateInput[] {
  return shipments.map((s) => {
    const rev = reversals.get(s.id);
    return {
      commissionBase: s.commission_base,
      platformShare: s.platform_share,
      managerNet: s.manager_net,
      platformShareReversed: rev?.platform ?? 0,
      managerNetReversed: rev?.manager ?? 0,
    };
  });
}

export type AnalyticsSummary = {
  all: ChannelTotals;
  online: ChannelTotals;
  offline: ChannelTotals;
  unsettledDebtBdt: number;
  suspendedProducts: number;
  rangeFrom: string | null;
};

export async function getAnalyticsSummary(
  filter: AnalyticsFilter = {},
): Promise<AnalyticsSummary> {
  const fromSql = filter.fromSql ?? startOfBdMonthSql();
  const scoped = { ...filter, fromSql: filter.fromSql === null ? null : fromSql };
  // null fromSql means all-time; omit from when explicitly null
  const queryFilter: AnalyticsFilter =
    filter.fromSql === null
      ? { storeId: filter.storeId, channel: filter.channel, toSql: filter.toSql }
      : scoped;

  const shipments = await loadDeliveredShipments(queryFilter);
  const reversals = await loadReversalsByShipment(shipments.map((s) => s.id));
  const inputs = toAggregateInputs(shipments, reversals);

  const online = foldShipmentTotals(
    toAggregateInputs(
      shipments.filter((s) => s.sale_channel === "online"),
      reversals,
    ),
  );
  const offline = foldShipmentTotals(
    toAggregateInputs(
      shipments.filter((s) => s.sale_channel === "offline"),
      reversals,
    ),
  );

  const unsettledShipments = shipments.filter((s) => !s.commission_settled_at);
  const unsettledInputs = toAggregateInputs(unsettledShipments, reversals);

  const [suspendedRow] = await db
    .select({ total: count() })
    .from(products)
    .where(eq(products.publish_state, "suspended"));

  return {
    all: foldShipmentTotals(inputs),
    online,
    offline,
    unsettledDebtBdt: unsettledDebtBdt(unsettledInputs),
    suspendedProducts: suspendedRow?.total ?? 0,
    rangeFrom: queryFilter.fromSql ?? null,
  };
}

export type StoreBreakdownRow = {
  storeId: number;
  storeName: string;
  totals: ChannelTotals;
  unsettledDebtBdt: number;
};

export async function getStoreBreakdown(
  filter: Omit<AnalyticsFilter, "storeId"> = {},
): Promise<StoreBreakdownRow[]> {
  const fromSql = filter.fromSql ?? startOfBdMonthSql();
  const queryFilter: AnalyticsFilter =
    filter.fromSql === null
      ? { channel: filter.channel, toSql: filter.toSql }
      : { ...filter, fromSql };

  const shipments = await loadDeliveredShipments(queryFilter);
  const reversals = await loadReversalsByShipment(shipments.map((s) => s.id));

  const byStore = new Map<number, ShipmentAggRow[]>();
  for (const s of shipments) {
    const list = byStore.get(s.store_id) ?? [];
    list.push(s);
    byStore.set(s.store_id, list);
  }

  const storeRows = await db
    .select({ id: stores.id, name: stores.name })
    .from(stores);
  const nameMap = new Map(storeRows.map((r) => [r.id, r.name]));

  const out: StoreBreakdownRow[] = [];
  for (const [storeId, rows] of byStore) {
    const inputs = toAggregateInputs(rows, reversals);
    const unsettled = toAggregateInputs(
      rows.filter((r) => !r.commission_settled_at),
      reversals,
    );
    out.push({
      storeId,
      storeName: nameMap.get(storeId) ?? `Store ${storeId}`,
      totals: foldShipmentTotals(inputs),
      unsettledDebtBdt: unsettledDebtBdt(unsettled),
    });
  }

  out.sort((a, b) => b.totals.platformShareNet - a.totals.platformShareNet);
  return out;
}

export type TopProductRow = {
  productId: number;
  productName: string;
  qty: number;
  revenue: number;
};

export async function getTopProducts(
  filter: AnalyticsFilter = {},
  limit = 10,
): Promise<TopProductRow[]> {
  const fromSql = filter.fromSql ?? startOfBdMonthSql();
  const queryFilter: AnalyticsFilter =
    filter.fromSql === null
      ? { storeId: filter.storeId, channel: filter.channel, toSql: filter.toSql }
      : { ...filter, fromSql };

  const shipments = await loadDeliveredShipments(queryFilter);
  if (shipments.length === 0) return [];

  const ids = shipments.map((s) => s.id);
  const rows = await db
    .select({
      product_id: order_lines.product_id,
      product_name: order_lines.product_name,
      qty: sql<number>`cast(sum(${order_lines.qty}) as unsigned)`,
      revenue: sql<number>`cast(sum(${order_lines.unit_price} * ${order_lines.qty}) as unsigned)`,
    })
    .from(order_lines)
    .where(inArray(order_lines.shipment_id, ids))
    .groupBy(order_lines.product_id, order_lines.product_name)
    .orderBy(desc(sql`sum(${order_lines.unit_price} * ${order_lines.qty})`))
    .limit(limit);

  return rows.map((r) => ({
    productId: r.product_id,
    productName: r.product_name,
    qty: Number(r.qty) || 0,
    revenue: Number(r.revenue) || 0,
  }));
}

export type UnsettledShipmentRow = {
  id: number;
  orderId: number;
  orderRef: string;
  storeId: number;
  storeName: string;
  shipmentIndex: number;
  saleChannel: SaleChannel;
  platformShare: number;
  platformShareReversed: number;
  unsettledShare: number;
  updatedAt: Date;
};

export async function listUnsettledShipments(opts?: {
  limit?: number;
}): Promise<UnsettledShipmentRow[]> {
  const { orders } = await import("@/shared/db/schema");
  const rows = await db
    .select({
      id: order_shipments.id,
      orderId: order_shipments.order_id,
      orderRef: orders.order_ref,
      storeId: order_shipments.store_id,
      storeName: stores.name,
      shipmentIndex: order_shipments.shipment_index,
      saleChannel: order_shipments.sale_channel,
      platformShare: order_shipments.platform_share,
      updatedAt: order_shipments.updated_at,
    })
    .from(order_shipments)
    .innerJoin(orders, eq(order_shipments.order_id, orders.id))
    .innerJoin(stores, eq(order_shipments.store_id, stores.id))
    .where(
      and(
        eq(order_shipments.status, "delivered"),
        isNull(order_shipments.commission_settled_at),
      ),
    )
    .orderBy(desc(order_shipments.updated_at))
    .limit(opts?.limit ?? 100);

  const reversals = await loadReversalsByShipment(rows.map((r) => r.id));
  return rows.map((r) => {
    const rev = reversals.get(r.id)?.platform ?? 0;
    return {
      id: r.id,
      orderId: r.orderId,
      orderRef: r.orderRef,
      storeId: r.storeId,
      storeName: r.storeName,
      shipmentIndex: r.shipmentIndex,
      saleChannel: r.saleChannel,
      platformShare: r.platformShare,
      platformShareReversed: rev,
      unsettledShare: Math.max(0, r.platformShare - rev),
      updatedAt: r.updatedAt,
    };
  });
}

export { emptyChannelTotals };
