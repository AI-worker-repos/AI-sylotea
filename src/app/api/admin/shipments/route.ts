/**
 * GET /api/admin/shipments — scoped shipment list for managers/staff/admin.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { canAccessOnlineShipments } from "@/modules/admin/permissions";
import { ORDER_STATUSES } from "@/shared/db/schema";
import type { OrderStatus } from "@/shared/db/schema";
import { listShipmentsWithOrderForStore } from "@/modules/orders/repository";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish admin setup first." }, { status: 403 });
  }

  if (
    !canAccessOnlineShipments({
      role: auth.admin.role,
      canManageOnlineOrders: auth.admin.canManageOnlineOrders,
    })
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const storeIdParam = request.nextUrl.searchParams.get("storeId");
  const statusParam = request.nextUrl.searchParams.get("status");
  const status =
    statusParam && ORDER_STATUSES.includes(statusParam as OrderStatus)
      ? (statusParam as OrderStatus)
      : undefined;

  let storeId: number | null = null;
  if (isSuperAdmin(auth.admin)) {
    const n = Number(storeIdParam);
    if (!Number.isInteger(n) || n <= 0) {
      return NextResponse.json(
        { error: "storeId is required for admin shipment lists." },
        { status: 400 },
      );
    }
    storeId = n;
  } else {
    storeId = auth.admin.storeId;
    if (!storeId) {
      return NextResponse.json({ error: "No store assigned." }, { status: 403 });
    }
  }

  const rows = await listShipmentsWithOrderForStore(storeId, {
    status,
    limit: 100,
  });

  // Managers may see store_id internally in admin; omit for customer-facing safety habit.
  // Admin UI for managers shows store only for admin role.
  return NextResponse.json({
    shipments: rows.map((r) => ({
      id: r.id,
      orderRef: r.order_ref,
      shipmentIndex: r.shipment_index,
      shipmentCount: r.shipment_count,
      status: r.status,
      subtotal: r.subtotal,
      deliveryCharge: r.delivery_charge,
      customerName: r.customer_name,
      customerPhone: r.customer_phone,
      district: r.district,
      createdAt: r.created_at,
      ...(isSuperAdmin(auth.admin) ? { storeId: r.store_id } : {}),
    })),
  });
}
