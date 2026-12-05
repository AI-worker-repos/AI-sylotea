import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { ORDER_STATUSES } from "@/shared/db/schema";
import { requireAdmin, isSuperAdmin } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { updateOrderStatusViaShipments } from "@/modules/orders/update-shipment-status";
import { can, canAccessOnlineShipments } from "@/modules/admin/permissions";

const statusSchema = z.object({
  status: z.enum(ORDER_STATUSES as [string, ...string[]]),
  admin_note: z.string().max(2000).optional().default(""),
});

interface RouteContext {
  params: Promise<{ ref: string }>;
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish admin setup first." }, { status: 403 });
  }

  const mayManage =
    (isSuperAdmin(auth.admin) && can(auth.admin.role, "orders.manage")) ||
    canAccessOnlineShipments({
      role: auth.admin.role,
      canManageOnlineOrders: auth.admin.canManageOnlineOrders,
    });
  if (!mayManage) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { ref } = await params;
  const orderRef = ref.toUpperCase();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: { status: string; admin_note: string };
  try {
    parsed = statusSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const result = await updateOrderStatusViaShipments(
      orderRef,
      parsed.status as (typeof ORDER_STATUSES)[number],
      {
        id: auth.admin.id,
        role: auth.admin.role,
        username: auth.admin.username,
        storeId: auth.admin.storeId,
        canManageOnlineOrders: auth.admin.canManageOnlineOrders,
      },
      auditMetaFrom(request.headers),
      parsed.admin_note || undefined,
    );

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/status] DB error:", err);
    return NextResponse.json({ error: "Failed to update order." }, { status: 500 });
  }
}
