import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { rejectRate } from "@/modules/admin/commissions/use-cases";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  const { id: idStr } = await params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  const result = await rejectRate(
    id,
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
