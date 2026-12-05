/**
 * POST /api/admin/offline-sales
 * Thin adapter over recordOfflineSale use case.
 */

import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/modules/admin/auth";
import { recordOfflineSale } from "@/modules/orders/record-offline-sale";

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  try {
    const recordedBy = auth.admin.kind === "user" ? auth.admin.id : null;
    const result = await recordOfflineSale({ body, recordedBy });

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
