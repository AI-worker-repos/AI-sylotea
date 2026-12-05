/**
 * GET /api/checkout/delivery-quote
 * Public summed delivery quote — never returns store ids/names.
 *
 * Query: district, upazila, lines=slug:variant:qty,slug:variant:qty
 */
import { NextRequest, NextResponse } from "next/server";
import { quoteDelivery } from "@/modules/orders/delivery-quote";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const district = (searchParams.get("district") ?? "").trim();
  const upazila = (searchParams.get("upazila") ?? "").trim();
  const rawLines = (searchParams.get("lines") ?? "").trim();

  const lines = rawLines
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [slug, variantLabel, qtyStr] = part.split(":");
      return {
        slug: slug ?? "",
        variantLabel: decodeURIComponent(variantLabel ?? ""),
        qty: Number(qtyStr) || 1,
      };
    })
    .filter((l) => l.slug && l.variantLabel);

  const result = await quoteDelivery({ district, upazila, lines });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    zone: result.zone,
    subtotal: result.subtotal,
    deliveryCharge: result.deliveryCharge,
    total: result.total,
    shipmentCount: result.shipmentCount,
    shipments: result.shipments,
  });
}
