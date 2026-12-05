import { NextRequest, NextResponse } from "next/server";
import { requireCustomer } from "@/modules/customers/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { openDispute } from "@/modules/returns/dispute";

interface Ctx {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, ctx: Ctx) {
  const auth = await requireCustomer();
  if (auth.error) return auth.error;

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

  const result = await openDispute(
    id,
    body,
    {
      kind: "customer",
      id: auth.customer.id,
      username: `customer:${auth.customer.phone}`,
    },
    auditMetaFrom(request.headers),
  );

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
