import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  getCatalogChangeRequestById,
  markCatalogChangeRequest,
  cancelCatalogChangeRequest,
} from "@/shared/db/queries";
import { applyCatalogRequest } from "@/modules/admin/apply-catalog-request";
import {
  requireAdmin,
  isSuperAdmin,
  isManager,
} from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { reviewStaffStockRequest } from "@/modules/admin/staff-stock";
import {
  adminReviewProductRequest,
  promoteStaffSuggestion,
  rejectStaffSuggestion,
} from "@/modules/catalog/product-lifecycle";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const reviewSchema = z.object({
  decision: z.enum(["approve", "reject", "cancel"]),
  review_note: z.string().max(1000).optional().default(""),
});

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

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

  const actor = {
    id: auth.admin.id,
    role: auth.admin.role,
    username: auth.admin.username,
    storeId: auth.admin.storeId,
  };
  const meta = auditMetaFrom(request.headers);

  if (parsed.decision === "cancel") {
    if (existing.requested_by !== auth.admin.id) {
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

  // Staff stock → manager (or admin) via dedicated use case
  if (existing.kind === "staff_stock_update") {
    if (!isManager(auth.admin) && !isSuperAdmin(auth.admin)) {
      return NextResponse.json({ error: "Only a manager can review stock requests." }, { status: 403 });
    }
    const result = await reviewStaffStockRequest(
      id,
      parsed.decision === "approve" ? "approve" : "reject",
      actor,
      parsed.review_note,
      meta,
    );
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  }

  // Staff product suggestion → manager promote/reject
  if (existing.kind === "staff_product_suggestion") {
    if (!isManager(auth.admin) && !isSuperAdmin(auth.admin)) {
      return NextResponse.json({ error: "Only a manager can review suggestions." }, { status: 403 });
    }
    if (parsed.decision === "reject") {
      const result = await rejectStaffSuggestion(
        id,
        actor,
        parsed.review_note || "Rejected",
        meta,
      );
      if (!result.ok) {
        return NextResponse.json({ error: result.error }, { status: result.status });
      }
      return NextResponse.json({ ok: true });
    }
    const result = await promoteStaffSuggestion(id, actor, meta);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true, requestId: result.requestId ?? null });
  }

  // Product publish/edit → admin lifecycle review
  if (existing.kind === "product_publish" || existing.kind === "product_edit") {
    if (!isSuperAdmin(auth.admin)) {
      return NextResponse.json({ error: "Only an admin can review product publish/edits." }, { status: 403 });
    }
    const result = await adminReviewProductRequest(
      id,
      {
        action: parsed.decision === "approve" ? "approve" : "reject",
        reason: parsed.review_note,
      },
      actor,
      meta,
    );
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  }

  // Category requests + legacy → admin apply path
  if (!isSuperAdmin(auth.admin)) {
    return NextResponse.json(
      { error: "Only an admin can approve or reject this request." },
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

  const result = await applyCatalogRequest(existing, auth.admin.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
