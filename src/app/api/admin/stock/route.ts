import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import { upsertStockRow, getProductById } from "@/shared/db/queries";
import { revalidatePath } from "next/cache";
import {
  requireSuperAdmin,
  canWriteCatalogDirectly,
} from "@/modules/admin/auth";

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
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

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

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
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

    return NextResponse.json({ ok: true, updated: parsed.rows.length });
  } catch (err) {
    console.error("[admin/stock] DB error:", err);
    return NextResponse.json({ error: "Failed to save stock data." }, { status: 500 });
  }
}
