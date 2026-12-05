import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { upsertStockRow, getProductById } from "@/shared/db/queries";
import { revalidatePath } from "next/cache";
import {
  requireAdmin,
  isSuperAdmin,
  isManager,
  isStaff,
} from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { createCatalogChangeRequest } from "@/modules/admin/repository";
import { auditMetaFrom, writeAudit } from "@/modules/admin/audit";

const stockRowSchema = z.object({
  product_id: z.number().int().positive(),
  variant_label: z.string().min(1).max(50),
  stock_qty: z.number().int().min(0).max(99999).nullable(),
  is_available: z.boolean(),
});

const stockBodySchema = z.object({
  rows: z.array(stockRowSchema).min(1).max(500),
});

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

  let parsed: z.infer<typeof stockBodySchema>;
  try {
    parsed = stockBodySchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const meta = auditMetaFrom(request.headers);

  // Staff → request for manager approval (never admin)
  if (isStaff(auth.admin) && can(auth.admin.role, "stock.request")) {
    const requestId = await createCatalogChangeRequest({
      entity: "stock",
      action: "update",
      kind: "staff_stock_update",
      targetId: parsed.rows[0]?.product_id ?? null,
      payload: { rows: parsed.rows },
      requestedBy: auth.admin.id,
    });
    await writeAudit({
      actorId: auth.admin.id,
      actorRole: auth.admin.role,
      actorUsername: auth.admin.username,
      action: "stock.request",
      entityType: "stock",
      entityId: String(requestId),
      newValues: { rows: parsed.rows.length },
      status: "success",
      meta,
    });
    return NextResponse.json({
      ok: true,
      pending: true,
      requestId,
      message: "Stock update submitted for manager approval.",
    });
  }

  if (!can(auth.admin.role, "stock.update_direct")) {
    return NextResponse.json({ error: "You cannot update stock." }, { status: 403 });
  }

  // Scope: managers only touch own-store products
  if (isManager(auth.admin)) {
    for (const row of parsed.rows) {
      const product = await getProductById(row.product_id).catch(() => null);
      if (!product || product.owner_store_id !== auth.admin.storeId) {
        return NextResponse.json(
          { error: "You can only update stock for your own products." },
          { status: 403 },
        );
      }
    }
  } else if (!isSuperAdmin(auth.admin)) {
    return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }

  try {
    await Promise.all(
      parsed.rows.map((row) =>
        upsertStockRow(row.product_id, row.variant_label, row.stock_qty, row.is_available),
      ),
    );

    revalidatePath("/");
    revalidatePath("/shop");

    const productIds = [...new Set(parsed.rows.map((r) => r.product_id))];
    await Promise.all(
      productIds.map(async (id) => {
        const product = await getProductById(id).catch(() => null);
        if (product?.slug) revalidatePath(`/product/${product.slug}`);
      }),
    );

    await writeAudit({
      actorId: auth.admin.id,
      actorRole: auth.admin.role,
      actorUsername: auth.admin.username,
      action: "stock.update",
      entityType: "stock",
      entityId: String(productIds[0] ?? ""),
      newValues: { updated: parsed.rows.length },
      status: "success",
      meta,
    });

    return NextResponse.json({ ok: true, updated: parsed.rows.length });
  } catch (err) {
    console.error("[admin/stock] DB error:", err);
    return NextResponse.json({ error: "Failed to save stock data." }, { status: 500 });
  }
}
