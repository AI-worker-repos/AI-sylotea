/**
 * GET /api/catalog/availability?slugs=a,b,c
 * Public: which product slugs are currently live/sellable.
 */
import { NextRequest, NextResponse } from "next/server";
import { getVariantPricingBySlugs } from "@/modules/catalog/repository";

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("slugs") ?? "";
  const slugs = [
    ...new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 40),
    ),
  ];
  if (slugs.length === 0) {
    return NextResponse.json({ live: [] });
  }

  try {
    const map = await getVariantPricingBySlugs(slugs);
    return NextResponse.json({ live: [...map.keys()] });
  } catch (err) {
    console.error("[catalog/availability]", err);
    return NextResponse.json({ error: "Failed to check availability." }, { status: 500 });
  }
}
