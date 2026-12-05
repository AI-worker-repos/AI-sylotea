/**
 * POST /api/admin/orders/[ref]/invoice
 *
 * Admin-only: generate (or regenerate) the COD invoice PDF from persisted
 * order + order_lines prices, upload to img.sylotea.com, save invoice_id.
 */

import { NextRequest, NextResponse } from "next/server";
import { imgApiKey } from "@/shared/config/env.server";
import { regenerateInvoiceForOrderRef } from "@/modules/media/create-and-store-invoice";
import { requireSuperAdmin } from "@/modules/admin/auth";

interface RouteContext {
  params: Promise<{ ref: string }>;
}

export async function POST(_request: NextRequest, { params }: RouteContext) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;

  if (!imgApiKey()) {
    return NextResponse.json(
      { error: "Image service not configured (IMG_API_KEY missing)." },
      { status: 503 },
    );
  }

  const { ref } = await params;
  const orderRef = ref.toUpperCase();

  const result = await regenerateInvoiceForOrderRef(orderRef);
  if (!result.ok) {
    const status =
      result.error === "Order not found"
        ? 404
        : result.stage === "config"
          ? 400
          : 502;
    return NextResponse.json(
      {
        error:
          result.stage === "pdf_generate"
            ? "Could not generate the invoice PDF. Please try again."
            : result.stage === "pdf_upload"
              ? "Could not upload the invoice. Please try again."
              : result.stage === "invoice_id_save"
                ? "Invoice uploaded but could not save the reference. Contact support."
                : result.error,
        stage: result.stage,
      },
      { status },
    );
  }

  return NextResponse.json({ ok: true, invoice_id: result.invoiceId });
}
