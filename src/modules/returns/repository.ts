/**
 * Return requests repository.
 */
import { db } from "@/shared/db/client";
import {
  return_requests,
  order_shipments,
  orders,
} from "@/shared/db/schema";
import type {
  ReturnRequest,
  ReturnStatus,
  OrderShipment,
} from "@/shared/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";

const OPEN_STATUSES: ReturnStatus[] = [
  "requested",
  "manager_approved",
  "disputed",
];

export async function getReturnById(id: number): Promise<ReturnRequest | null> {
  const [row] = await db
    .select()
    .from(return_requests)
    .where(eq(return_requests.id, id))
    .limit(1);
  return row ?? null;
}

export async function listReturnsForCustomer(
  customerId: number,
): Promise<ReturnRequest[]> {
  return db
    .select()
    .from(return_requests)
    .where(eq(return_requests.customer_id, customerId))
    .orderBy(desc(return_requests.created_at));
}

export async function listReturnsForStore(
  storeId: number,
): Promise<Array<ReturnRequest & { order_ref: string; shipment_index: number }>> {
  const rows = await db
    .select({
      ret: return_requests,
      order_ref: orders.order_ref,
      shipment_index: order_shipments.shipment_index,
    })
    .from(return_requests)
    .innerJoin(
      order_shipments,
      eq(return_requests.shipment_id, order_shipments.id),
    )
    .innerJoin(orders, eq(return_requests.order_id, orders.id))
    .where(eq(order_shipments.store_id, storeId))
    .orderBy(desc(return_requests.created_at))
    .limit(100);

  return rows.map((r) => ({
    ...r.ret,
    order_ref: r.order_ref,
    shipment_index: r.shipment_index,
  }));
}

export async function listAllReturns(): Promise<
  Array<
    ReturnRequest & {
      order_ref: string;
      shipment_index: number;
      store_id: number;
    }
  >
> {
  const rows = await db
    .select({
      ret: return_requests,
      order_ref: orders.order_ref,
      shipment_index: order_shipments.shipment_index,
      store_id: order_shipments.store_id,
    })
    .from(return_requests)
    .innerJoin(
      order_shipments,
      eq(return_requests.shipment_id, order_shipments.id),
    )
    .innerJoin(orders, eq(return_requests.order_id, orders.id))
    .orderBy(desc(return_requests.created_at))
    .limit(200);

  return rows.map((r) => ({
    ...r.ret,
    order_ref: r.order_ref,
    shipment_index: r.shipment_index,
    store_id: r.store_id,
  }));
}

export async function hasOpenReturnForShipment(
  shipmentId: number,
): Promise<boolean> {
  const [row] = await db
    .select({ id: return_requests.id })
    .from(return_requests)
    .where(
      and(
        eq(return_requests.shipment_id, shipmentId),
        inArray(return_requests.status, OPEN_STATUSES),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function insertReturnRequest(input: {
  orderId: number;
  shipmentId: number;
  customerId: number;
  reason: string;
  customerNote?: string;
  requestedAmountBdt: number;
}): Promise<number> {
  const [result] = await db.insert(return_requests).values({
    order_id: input.orderId,
    shipment_id: input.shipmentId,
    customer_id: input.customerId,
    status: "requested",
    reason: input.reason,
    customer_note: input.customerNote ?? null,
    requested_amount_bdt: input.requestedAmountBdt,
  });
  return (result as { insertId: number }).insertId;
}

export async function updateReturnRow(
  id: number,
  patch: Partial<{
    status: ReturnStatus;
    approved_amount_bdt: number | null;
    platform_share_reversed: number;
    manager_net_reversed: number;
    refunded_at: Date | null;
    decided_by: number | null;
    decided_at: Date | null;
    decision_note: string | null;
    dispute_opened_by: "customer" | "manager" | "admin" | null;
    dispute_note: string | null;
    admin_resolution_note: string | null;
  }>,
): Promise<boolean> {
  const [result] = await db
    .update(return_requests)
    .set({ ...patch, updated_at: new Date() })
    .where(eq(return_requests.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

export async function getShipmentWithOrder(shipmentId: number): Promise<{
  shipment: OrderShipment;
  order_ref: string;
  customer_id: number | null;
  customer_phone: string;
} | null> {
  const [row] = await db
    .select({
      shipment: order_shipments,
      order_ref: orders.order_ref,
      customer_id: orders.customer_id,
      customer_phone: orders.customer_phone,
    })
    .from(order_shipments)
    .innerJoin(orders, eq(order_shipments.order_id, orders.id))
    .where(eq(order_shipments.id, shipmentId))
    .limit(1);
  if (!row) return null;
  return row;
}

/** Closed statuses that block a new open request. */
export function isTerminalReturnStatus(status: ReturnStatus): boolean {
  return status === "refunded" || status === "admin_resolved" || status === "manager_rejected";
}

export { OPEN_STATUSES };
