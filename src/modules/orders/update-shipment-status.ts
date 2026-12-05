/**
 * Update a shipment status and roll up the parent order (Run 3 / locked §13.12).
 */
import type { OrderStatus } from "@/shared/db/schema";
import { can, canAccessOnlineShipments } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import {
  getOrderByRef,
  getOrderRefById,
  getShipmentById,
  listShipmentsForOrder,
  setParentOrderStatus,
  updateShipmentStatusRow,
} from "@/modules/orders/repository";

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
  return null;
}

type Actor = {
  id: number;
  role: "admin" | "manager" | "staff" | "bootstrap";
  username: string;
  storeId: number | null;
  canManageOnlineOrders?: boolean;
};

export async function updateShipmentStatus(
  shipmentId: number,
  status: OrderStatus,
  actor: Actor,
  meta?: AuditMeta,
  adminNote?: string,
): Promise<{ ok: true; orderRef: string } | { ok: false; error: string; status: number }> {
  const shipment = await getShipmentById(shipmentId);
  if (!shipment) {
    return { ok: false, error: "Shipment not found.", status: 404 };
  }

  const isAdmin = actor.role === "admin" && can(actor.role, "orders.manage");
  const canOwn =
    canAccessOnlineShipments(actor) &&
    actor.storeId != null &&
    actor.storeId === shipment.store_id;

  if (!isAdmin && !canOwn) {
    return { ok: false, error: "You cannot update this shipment.", status: 403 };
  }
  if (
    !isAdmin &&
    actor.role === "manager" &&
    !can(actor.role, "orders.update_own_shipments")
  ) {
    return { ok: false, error: "You cannot update shipments.", status: 403 };
  }

  const ok = await updateShipmentStatusRow(shipmentId, status, actor.id);
  if (!ok) {
    return { ok: false, error: "Could not update shipment.", status: 409 };
  }

  const siblings = await listShipmentsForOrder(shipment.order_id);
  const parentStatus = rollupParentStatus(
    siblings.map((s) => (s.id === shipmentId ? status : s.status)),
  );
  if (parentStatus) {
    await setParentOrderStatus(shipment.order_id, parentStatus, actor.id);
  }

  const orderRef = (await getOrderRefById(shipment.order_id)) ?? "";

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "shipment.status.update",
    entityType: "order_shipment",
    entityId: String(shipmentId),
    newValues: {
      status,
      parentStatus,
      adminNote: adminNote ?? null,
    },
    status: "success",
    meta,
  });

  return { ok: true, orderRef };
}

/** Admin convenience: update all shipments (and parent) for an order_ref. */
export async function updateOrderStatusViaShipments(
  orderRef: string,
  status: OrderStatus,
  actor: Actor,
  meta?: AuditMeta,
  adminNote?: string,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const order = await getOrderByRef(orderRef);
  if (!order) return { ok: false, error: "Order not found.", status: 404 };

  if (actor.role === "admin" && can(actor.role, "orders.manage")) {
    for (const s of order.shipments) {
      const result = await updateShipmentStatus(
        s.id,
        status,
        actor,
        meta,
        adminNote,
      );
      if (!result.ok) return result;
    }
    return { ok: true };
  }

  // Managers/staff: only when a single own shipment exists on this order
  if (order.shipments.length === 1) {
    return updateShipmentStatus(
      order.shipments[0].id,
      status,
      actor,
      meta,
      adminNote,
    ).then((r) => (r.ok ? { ok: true as const } : r));
  }

  return {
    ok: false,
    error: "Update each shipment separately for multi-store orders.",
    status: 400,
  };
}
