/**
 * PATCH /api/admin/shipments/[id]/status
 */
import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireAdmin } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { ORDER_STATUSES } from "@/shared/db/schema";
import { updateShipmentStatus } from "@/modules/orders/update-shipment-status";
import { revalidatePath } from "next/cache";

const bodySchema = z.object({
  status: z.enum(ORDER_STATUSES as [string, ...string[]]),
  admin_note: z.string().max(2000).optional().default(""),
});

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish admin setup first." }, { status: 403 });
  }

  const { id: idStr } = await ctx.params;
  const shipmentId = Number(idStr);
  if (!Number.isInteger(shipmentId) || shipmentId <= 0) {
    return NextResponse.json({ error: "Invalid shipment id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = await updateShipmentStatus(
    shipmentId,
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

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${result.orderRef}`);
  return NextResponse.json({ ok: true, orderRef: result.orderRef });
}
