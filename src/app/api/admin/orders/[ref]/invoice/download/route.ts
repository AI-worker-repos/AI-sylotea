/**
 * GET /api/admin/orders/[ref]/invoice/download
 *
 * Admin-only: generates a 5-minute signed download URL for the COD invoice PDF.
 */

import { NextRequest, NextResponse } from "next/server";
import { imgApiKey } from "@/shared/config/env.server";
import { getOrderByRef } from "@/shared/db/queries";
import { buildSignedDownloadUrl } from "@/modules/media/img-host";
import { requireSuperAdmin } from "@/modules/admin/auth";

interface RouteContext {
  params: Promise<{ ref: string }>;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  const apiKey = imgApiKey();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Image service not configured (IMG_API_KEY missing)." },
      { status: 503 },
    );
  }

  const { ref } = await params;
  const orderRef = ref.toUpperCase();

  const order = await getOrderByRef(orderRef);
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (!order.invoice_id) {
    return NextResponse.json(
      { error: "No invoice has been generated for this order." },
      { status: 404 },
    );
  }

  const url = buildSignedDownloadUrl(order.invoice_id, apiKey);
  return NextResponse.json({ url });
}
