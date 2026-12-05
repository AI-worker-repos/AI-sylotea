/**
 * GET/PUT /api/admin/stores/[id]/delivery-rates
 */
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin, isSuperAdmin, isManager } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { auditMetaFrom } from "@/modules/admin/audit";
import {
  listStoreDeliveryRates,
  setStoreDeliveryRates,
} from "@/modules/orders/delivery-rates";
import { deliveryZones } from "@/shared/config/delivery";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, ctx: Ctx) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish admin setup first." }, { status: 403 });
  }
  if (!can(auth.admin.role, "delivery.manage_own")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { id: idStr } = await ctx.params;
  const storeId = Number(idStr);
  if (!Number.isInteger(storeId) || storeId <= 0) {
    return NextResponse.json({ error: "Invalid store id." }, { status: 400 });
  }

  if (isManager(auth.admin) && auth.admin.storeId !== storeId) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  if (!isSuperAdmin(auth.admin) && !isManager(auth.admin)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const rows = await listStoreDeliveryRates(storeId);
  return NextResponse.json({
    storeId,
    rates: rows.map((r) => ({
      zone: r.zone,
      label: deliveryZones[r.zone]?.label ?? r.zone,
      chargeBdt: r.charge_bdt,
      freeDeliveryThresholdBdt: r.free_delivery_threshold_bdt,
    })),
  });
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish admin setup first." }, { status: 403 });
  }

  const { id: idStr } = await ctx.params;
  const storeId = Number(idStr);
  if (!Number.isInteger(storeId) || storeId <= 0) {
    return NextResponse.json({ error: "Invalid store id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const result = await setStoreDeliveryRates(
    storeId,
    body,
    {
      id: auth.admin.id,
      role: auth.admin.role,
      username: auth.admin.username,
      storeId: auth.admin.storeId,
    },
    auditMetaFrom(request.headers),
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
