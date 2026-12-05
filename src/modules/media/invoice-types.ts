/**
 * Shared invoice payload shape used by PDF generation and upload orchestration.
 * Prices must come from server-verified order data (order-time or persisted lines),
 * never from client-supplied or live catalog re-lookup at download time.
 */

export interface InvoiceOrderData {
  orderRef: string;
  placedAt: Date;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  division: string;
  district: string;
  upazila: string;
  address: string;
  orderNote?: string;
  lines: Array<{
    name: string;
    variantLabel: string;
    qty: number;
    price: number;
  }>;
  subtotal: number;
  deliveryCharge: number;
  total: number;
}

/** PDF-safe money format — avoid Bengali Taka glyph which many PDF fonts lack. */
export function formatInvoiceMoney(price: number): string {
  return `Tk ${price.toLocaleString("en-BD")}`;
}

/** Strip control chars that can break PDF text nodes. */
export function pdfSafeText(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
}
