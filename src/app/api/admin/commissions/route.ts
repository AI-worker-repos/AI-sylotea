/**
 * GET  /api/admin/commissions?storeId= — list versions
 * POST /api/admin/commissions — offer or propose a rate
 */
import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireAdmin, isSuperAdmin, isManager } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import {
  listStoreCommissions,
  offerRate,
  proposeRateChange,
} from "@/modules/admin/commissions/use-cases";
import { COMMISSION_CHANNELS } from "@/shared/db/schema";

const postSchema = z.object({
  storeId: z.number().int().positive(),
  channel: z.enum(COMMISSION_CHANNELS),
  rateBps: z.number().int().min(0).max(10000),
  note: z.string().max(2000).optional().nullable(),
  mode: z.enum(["offer", "propose"]).default("offer"),
});

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user" || (!isSuperAdmin(auth.admin) && !isManager(auth.admin))) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const storeId = Number(request.nextUrl.searchParams.get("storeId"));
  if (!Number.isInteger(storeId) || storeId <= 0) {
    return NextResponse.json({ error: "storeId is required." }, { status: 400 });
  }

  const result = await listStoreCommissions(storeId, {
    id: auth.admin.id,
    role: auth.admin.role,
    username: auth.admin.username,
    storeId: auth.admin.storeId,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ commissions: result.rows });
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof postSchema>;
  try {
    parsed = postSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const actor = {
    id: auth.admin.id,
    role: auth.admin.role,
    username: auth.admin.username,
    storeId: auth.admin.storeId,
  };
  const meta = auditMetaFrom(request.headers);

  const result =
    parsed.mode === "propose" || isManager(auth.admin)
      ? await proposeRateChange(parsed, actor, meta)
      : await offerRate(parsed, actor, meta);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, id: result.id }, { status: 201 });
}
