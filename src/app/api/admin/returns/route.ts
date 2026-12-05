import { NextResponse } from "next/server";
import {
  requireAdmin,
  isSuperAdmin,
  isManager,
} from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import {
  listAllReturns,
  listReturnsForStore,
} from "@/modules/returns/repository";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish admin setup first." }, { status: 403 });
  }

  if (isSuperAdmin(auth.admin)) {
    const rows = await listAllReturns();
    return NextResponse.json({
      returns: rows.map((r) => ({
        id: r.id,
        orderRef: r.order_ref,
        shipmentIndex: r.shipment_index,
        storeId: r.store_id,
        status: r.status,
        reason: r.reason,
        requestedAmountBdt: r.requested_amount_bdt,
        approvedAmountBdt: r.approved_amount_bdt,
        platformShareReversed: r.platform_share_reversed,
        createdAt: r.created_at,
      })),
    });
  }

  if (
    isManager(auth.admin) &&
    can(auth.admin.role, "returns.manage_own") &&
    auth.admin.storeId
  ) {
    const rows = await listReturnsForStore(auth.admin.storeId);
    return NextResponse.json({
      returns: rows.map((r) => ({
        id: r.id,
        orderRef: r.order_ref,
        shipmentIndex: r.shipment_index,
        status: r.status,
        reason: r.reason,
        requestedAmountBdt: r.requested_amount_bdt,
        approvedAmountBdt: r.approved_amount_bdt,
        platformShareReversed: r.platform_share_reversed,
        createdAt: r.created_at,
      })),
    });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}
