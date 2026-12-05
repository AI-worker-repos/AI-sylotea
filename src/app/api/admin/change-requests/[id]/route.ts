import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  getCatalogChangeRequestById,
  markCatalogChangeRequest,
  cancelCatalogChangeRequest,
} from "@/shared/db/queries";
import { applyCatalogRequest } from "@/modules/admin/apply-catalog-request";
import {
  requireSuperAdmin,
  isSuperAdmin,
} from "@/modules/admin/auth";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const reviewSchema = z.object({
  decision: z.enum(["approve", "reject", "cancel"]),
  review_note: z.string().max(1000).optional().default(""),
});

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  const { id: idStr } = await params;
  const id = Number(idStr);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid request id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof reviewSchema>;
  try {
    parsed = reviewSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const existing = await getCatalogChangeRequestById(id);
  if (!existing) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }
  if (existing.status !== "pending") {
    return NextResponse.json({ error: "This request is no longer pending." }, { status: 409 });
  }

  // Staff may only cancel their own pending request
  if (parsed.decision === "cancel") {
    if (auth.admin.kind !== "user" || existing.requested_by !== auth.admin.id) {
      return NextResponse.json(
        { error: "You can only cancel your own pending requests." },
        { status: 403 },
      );
    }
    const ok = await cancelCatalogChangeRequest(id, auth.admin.id);
    if (!ok) {
      return NextResponse.json({ error: "Could not cancel request." }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  }

  if (!isSuperAdmin(auth.admin)) {
    return NextResponse.json(
      { error: "Only Super Admin can approve or reject requests." },
      { status: 403 },
    );
  }

  if (parsed.decision === "reject") {
    const ok = await markCatalogChangeRequest(
      id,
      "rejected",
      auth.admin.id,
      parsed.review_note || null,
    );
    if (!ok) {
      return NextResponse.json({ error: "Could not reject request." }, { status: 409 });
    }
    return NextResponse.json({ ok: true });
  }

  // approve
  const result = await applyCatalogRequest(existing, auth.admin.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
