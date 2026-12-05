/**
 * POST /api/admin/offline-sales
 * Thin adapter over recordOfflineSale use case (admin / manager / staff).
 */

import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { recordOfflineSale } from "@/modules/orders/record-offline-sale";

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish admin setup first." }, { status: 403 });
  }
  if (!can(auth.admin.role, "offline.record")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    const result = await recordOfflineSale({
      body,
      recordedBy: auth.admin.id,
      attemptedBy: auth.admin.id,
      actorUsername: auth.admin.username,
      actorStoreId: auth.admin.storeId,
      actorRole: auth.admin.role,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.status },
      );
    }

    revalidatePath("/admin");
    revalidatePath("/admin/offline");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/stock");

    return NextResponse.json(
      { ok: true, orderRef: result.orderRef },
      { status: 201 },
    );
  } catch (err) {
    console.error("[admin/offline-sales POST]", err);
    return NextResponse.json(
      { error: "Failed to record offline sale." },
      { status: 500 },
    );
  }
}
