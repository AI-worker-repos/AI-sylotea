import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { listUnsettledShipments } from "@/modules/analytics/repository";
import { markShipmentsSettledBatch } from "@/modules/admin/commissions/settle";
import { auditMetaFrom } from "@/modules/admin/audit";
import { revalidatePath } from "next/cache";

export async function GET() {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  if (
    auth.admin.kind !== "user" ||
    !can(auth.admin.role, "commissions.settle")
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const shipments = await listUnsettledShipments({ limit: 100 });
  return NextResponse.json({ shipments });
}

export async function POST(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish setup first." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const result = await markShipmentsSettledBatch(
    body,
    {
      id: auth.admin.id,
      role: auth.admin.role,
      username: auth.admin.username,
    },
    auditMetaFrom(request.headers),
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  revalidatePath("/admin/settlements");
  revalidatePath("/admin");
  return NextResponse.json(result);
}
