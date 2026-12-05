import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { resolveDispute } from "@/modules/returns/dispute";
import { revalidatePath } from "next/cache";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, ctx: Ctx) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish setup." }, { status: 403 });
  }

  const { id: idStr } = await ctx.params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const result = await resolveDispute(
    id,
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

  revalidatePath("/admin/returns");
  return NextResponse.json({ ok: true });
}
