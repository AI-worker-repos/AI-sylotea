/**
 * POST /api/admin/product-requests/[id]/review
 * Admin approve / approve_with_edits / reject for product_publish|product_edit
 * Manager promote/reject for staff_product_suggestion
 */
import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireAdmin } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import { getCatalogChangeRequestById } from "@/modules/admin/repository";
import {
  adminReviewProductRequest,
  promoteStaffSuggestion,
  rejectStaffSuggestion,
} from "@/modules/catalog/product-lifecycle";

interface RouteContext {
  params: Promise<{ id: string }>;
}

const variantSchema = z.object({
  label: z.string().min(1).max(50),
  price: z.number().int().positive(),
  sort_order: z.number().int().min(0).default(0),
});

const snapshotSchema = z.object({
  slug: z.string().min(2).max(200),
  name: z.string().min(1).max(200),
  description: z.string().max(5000).nullable(),
  category_slug: z.string().min(1).max(100),
  image_url: z.string().min(1).max(500),
  image_path: z.string().max(500).nullable(),
  is_featured: z.boolean(),
  sort_order: z.number().int().min(0),
  variants: z.array(variantSchema).min(1),
});

const bodySchema = z.object({
  action: z.enum([
    "approve",
    "approve_with_edits",
    "reject",
    "promote_suggestion",
    "reject_suggestion",
  ]),
  approvedPayload: snapshotSchema.optional(),
  reason: z.string().max(2000).optional(),
});

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  const { id: idStr } = await params;
  const requestId = Number(idStr);
  if (!Number.isInteger(requestId) || requestId <= 0) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof bodySchema>;
  try {
    parsed = bodySchema.parse(body);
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

  if (parsed.action === "promote_suggestion") {
    const result = await promoteStaffSuggestion(requestId, actor, meta);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      ok: true,
      productId: result.productId,
      requestId: result.requestId ?? null,
    });
  }

  if (parsed.action === "reject_suggestion") {
    const result = await rejectStaffSuggestion(
      requestId,
      actor,
      parsed.reason ?? "Rejected",
      meta,
    );
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  }

  const existing = await getCatalogChangeRequestById(requestId);
  if (!existing) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  const result = await adminReviewProductRequest(
    requestId,
    {
      action: parsed.action,
      approvedPayload: parsed.approvedPayload,
      reason: parsed.reason,
    },
    actor,
    meta,
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, productId: result.productId, requestId });
}
