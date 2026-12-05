import { NextRequest, NextResponse } from "next/server";
import { getStockForProducts } from "@/shared/db/queries";

/**
 * GET /api/stock?productId=1,2,3
 *
 * Public, cached 60 s. Returns stock availability for the requested product IDs.
 * Reads from product_variants (is_available + stock_qty columns).
 * Used as a fallback by StockAwareAddToCart for any pages that don't yet get
 * stock data server-side.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawIds = searchParams.get("productId") ?? "";

  const productIds = rawIds
    .split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0)
    .slice(0, 50);

  if (productIds.length === 0) {
    return NextResponse.json({}, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
    });
  }

  try {
    const rows = await getStockForProducts(productIds);

    // Build lookup: productId → variantLabel → { is_available, stock_qty }
    const result: Record<
      number,
      Record<string, { is_available: boolean; stock_qty: number | null }>
    > = {};

    for (const row of rows) {
      if (!result[row.product_id]) result[row.product_id] = {};
      result[row.product_id]![row.variant_label] = {
        is_available: row.is_available,
        stock_qty: row.stock_qty ?? null,
      };
    }

    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
    });
  } catch (err) {
    console.error("[stock] DB error:", err);
    return NextResponse.json({}, {
      headers: { "Cache-Control": "no-store" },
    });
  }
}
