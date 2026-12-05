import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { decideReturn, recordRefund } from "@/modules/returns/decide-return";
import { openDispute } from "@/modules/returns/dispute";
import { getReturnById, getShipmentWithOrder } from "@/modules/returns/repository";
import { revalidatePath } from "next/cache";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, ctx: Ctx) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish setup." }, { status: 403 });
  }

  const { id: idStr } = await ctx.params;
  const id = Number(idStr);
  const row = await getReturnById(id);
  if (!row) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const ctxShip = await getShipmentWithOrder(row.shipment_id);
  if (
    auth.admin.role === "manager" &&
    ctxShip &&
    ctxShip.shipment.store_id !== auth.admin.storeId
  ) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  return NextResponse.json({
    return: {
      id: row.id,
      orderRef: ctxShip?.order_ref,
      shipmentId: row.shipment_id,
      shipmentIndex: ctxShip?.shipment.shipment_index,
      status: row.status,
      reason: row.reason,
      customerNote: row.customer_note,
      requestedAmountBdt: row.requested_amount_bdt,
      approvedAmountBdt: row.approved_amount_bdt,
      platformShareReversed: row.platform_share_reversed,
      managerNetReversed: row.manager_net_reversed,
      decisionNote: row.decision_note,
      disputeNote: row.dispute_note,
      adminResolutionNote: row.admin_resolution_note,
      createdAt: row.created_at,
      ...(auth.admin.role === "admin"
        ? { storeId: ctxShip?.shipment.store_id }
        : {}),
    },
  });
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish setup." }, { status: 403 });
  }

  const { id: idStr } = await ctx.params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const actor = {
    id: auth.admin.id,
    role: auth.admin.role,
    username: auth.admin.username,
    storeId: auth.admin.storeId,
  };
  const meta = auditMetaFrom(request.headers);

  const action = String(body.action ?? "");
  let result: { ok: true } | { ok: false; status: number; error: string };

  if (action === "decide") {
    result = await decideReturn(id, body, actor, meta);
  } else if (action === "refund") {
    result = await recordRefund(id, body, actor, meta);
  } else if (action === "dispute") {
    result = await openDispute(
      id,
      body,
      {
        kind: auth.admin.role === "admin" ? "admin" : "manager",
        id: auth.admin.id,
        username: auth.admin.username,
        storeId: auth.admin.storeId,
      },
      meta,
    );
  } else {
    return NextResponse.json(
      { error: "action must be decide, refund, or dispute." },
      { status: 400 },
    );
  }

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  revalidatePath("/admin/returns");
  return NextResponse.json({ ok: true });
}
