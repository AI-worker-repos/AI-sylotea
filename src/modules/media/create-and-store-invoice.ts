/**
 * Shared invoice pipeline: generate PDF → upload private file → save invoice_id.
 * Used by order creation (best-effort) and admin regenerate (explicit retry).
 */

import { generateInvoicePdf } from "@/modules/media/invoice-pdf";
import { uploadPrivateFile } from "@/modules/media/img-host";
import { saveOrderInvoiceId, getOrderByRef } from "@/modules/orders/repository";
import type { InvoiceOrderData } from "@/modules/media/invoice-types";
import { imgApiKey } from "@/shared/config/env.server";

export type InvoicePipelineResult =
  | { ok: true; invoiceId: string }
  | { ok: false; stage: "config" | "pdf_generate" | "pdf_upload" | "invoice_id_save"; error: string };

function logStage(
  level: "info" | "error" | "warn",
  orderRef: string,
  stage: string,
  detail?: string,
): void {
  const prefix = `[invoice] orderRef=${orderRef} stage=${stage}`;
  const msg = detail ? `${prefix} ${detail}` : prefix;
  if (level === "error") console.error(msg);
  else if (level === "warn") console.warn(msg);
  else console.info(msg);
}

/** Build invoice payload from a persisted order + order_lines (saved unit prices). */
export function invoiceDataFromPersistedOrder(
  order: NonNullable<Awaited<ReturnType<typeof getOrderByRef>>>,
): InvoiceOrderData {
  return {
    orderRef: order.order_ref,
    placedAt: order.created_at instanceof Date ? order.created_at : new Date(order.created_at),
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    customerEmail: order.customer_email ?? "",
    division: order.division,
    district: order.district,
    upazila: order.upazila,
    address: order.customer_address,
    orderNote: order.order_note ?? undefined,
    lines: order.lines.map((l) => ({
      name: l.product_name,
      variantLabel: l.variant_label,
      qty: l.qty,
      price: l.unit_price,
    })),
    subtotal: order.subtotal,
    deliveryCharge: order.delivery_charge,
    total: order.total,
  };
}

/**
 * Generate, upload, and persist an invoice for the given order data.
 * Does not throw — returns a structured result for callers to handle.
 */
export async function createAndStoreInvoice(
  order: InvoiceOrderData,
  apiKey?: string,
): Promise<InvoicePipelineResult> {
  const { orderRef } = order;
  const resolvedKey = apiKey ?? imgApiKey();

  if (!resolvedKey) {
    logStage("warn", orderRef, "config", "IMG_API_KEY missing — invoice skipped");
    return { ok: false, stage: "config", error: "IMG_API_KEY missing" };
  }

  let pdfBytes: Uint8Array;
  try {
    logStage("info", orderRef, "pdf_generate", "starting");
    pdfBytes = await generateInvoicePdf(order);
    if (!pdfBytes.length || pdfBytes[0] !== 0x25 /* % */) {
      throw new Error("Generated output is not a valid PDF");
    }
    logStage("info", orderRef, "pdf_generate", `ok bytes=${pdfBytes.byteLength}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logStage("error", orderRef, "pdf_generate", msg);
    return { ok: false, stage: "pdf_generate", error: msg };
  }

  let invoiceId: string;
  try {
    logStage("info", orderRef, "pdf_upload", "starting");
    const filename = `invoice-${orderRef}.pdf`;
    invoiceId = await uploadPrivateFile(pdfBytes, filename, "application/pdf", resolvedKey);
    logStage("info", orderRef, "pdf_upload", "ok");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logStage("error", orderRef, "pdf_upload", msg);
    return { ok: false, stage: "pdf_upload", error: msg };
  }

  try {
    logStage("info", orderRef, "invoice_id_save", "starting");
    const saved = await saveOrderInvoiceId(orderRef, invoiceId);
    if (!saved) {
      const msg = "No order row updated — order may not be persisted yet";
      logStage("error", orderRef, "invoice_id_save", msg);
      return { ok: false, stage: "invoice_id_save", error: msg };
    }
    logStage("info", orderRef, "invoice_id_save", "ok");
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logStage("error", orderRef, "invoice_id_save", msg);
    return { ok: false, stage: "invoice_id_save", error: msg };
  }

  return { ok: true, invoiceId };
}

/** Regenerate from DB order_lines (admin retry). */
export async function regenerateInvoiceForOrderRef(
  orderRef: string,
): Promise<InvoicePipelineResult> {
  const order = await getOrderByRef(orderRef);
  if (!order) {
    return { ok: false, stage: "config", error: "Order not found" };
  }
  if (!order.lines.length) {
    return { ok: false, stage: "config", error: "Order has no line items" };
  }
  return createAndStoreInvoice(invoiceDataFromPersistedOrder(order));
}
