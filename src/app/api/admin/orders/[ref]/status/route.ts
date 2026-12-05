import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { updateOrderStatus } from "@/shared/db/queries";
import { ORDER_STATUSES } from "@/shared/db/schema";
import { requireSuperAdmin } from "@/modules/admin/auth";

const statusSchema = z.object({
  status: z.enum(ORDER_STATUSES as [string, ...string[]]),
  admin_note: z.string().max(2000).optional().default(""),
});

interface RouteContext {
  params: Promise<{ ref: string }>;
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  const { ref } = await params;
  const orderRef = ref.toUpperCase();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: { status: string; admin_note: string };
  try {
    parsed = statusSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const statusUpdatedBy = auth.admin.kind === "user" ? auth.admin.id : null;
    const updated = await updateOrderStatus(
      orderRef,
      parsed.status as Parameters<typeof updateOrderStatus>[1],
      parsed.admin_note || undefined,
      statusUpdatedBy,
    );

    if (!updated) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/status] DB error:", err);
    return NextResponse.json({ error: "Failed to update order." }, { status: 500 });
  }
}
