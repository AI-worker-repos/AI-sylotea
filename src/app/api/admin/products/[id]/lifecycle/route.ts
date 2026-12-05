/**
 * POST /api/admin/products/[id]/lifecycle
 * body.action: submit_publish | submit_edit | withdraw_edit | set_live
 */
import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { requireAdmin } from "@/modules/admin/auth";
import { auditMetaFrom } from "@/modules/admin/audit";
import {
  adminSetLive,
  submitFirstPublish,
  submitProductEdit,
  withdrawPendingEdit,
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

const bodySchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("submit_publish") }),
  z.object({ action: z.literal("withdraw_edit") }),
  z.object({ action: z.literal("set_live") }),
  z.object({ action: z.literal("submit_edit"), proposed: snapshotSchema }),
]);

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  const { id: idStr } = await params;
  const productId = Number(idStr);
  if (!Number.isInteger(productId) || productId <= 0) {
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

  let result;
  if (parsed.action === "submit_publish") {
    result = await submitFirstPublish(productId, actor, meta);
  } else if (parsed.action === "withdraw_edit") {
    result = await withdrawPendingEdit(productId, actor, meta);
  } else if (parsed.action === "set_live") {
    result = await adminSetLive(productId, actor, meta);
  } else {
    result = await submitProductEdit(productId, parsed.proposed, actor, meta);
  }

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    ok: true,
    productId: result.productId,
    requestId: result.requestId ?? null,
  });
}
