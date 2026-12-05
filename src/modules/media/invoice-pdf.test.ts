import { describe, expect, it } from "vitest";
import { generateInvoicePdf, formatInvoiceMoney } from "@/modules/media/invoice-pdf";
import type { InvoiceOrderData } from "@/modules/media/invoice-types";

const sampleOrder: InvoiceOrderData = {
  orderRef: "SYL-261112-A3B",
  placedAt: new Date("2026-11-12T10:00:00+06:00"),
  customerName: "Test Customer",
  customerPhone: "01712345678",
  customerEmail: "test@example.com",
  division: "Sylhet",
  district: "Sylhet",
  upazila: "Sylhet Sadar",
  address: "Probaho 9, Taltola",
  orderNote: "Leave at door",
  lines: [
    { name: "Sylhet Tea", variantLabel: "250g", qty: 2, price: 450 },
    { name: "Mustard Oil", variantLabel: "1L", qty: 1, price: 380 },
  ],
  subtotal: 1280,
  deliveryCharge: 0,
  total: 1280,
};

describe("formatInvoiceMoney", () => {
  it("uses Tk prefix instead of the Taka glyph", () => {
    expect(formatInvoiceMoney(1234)).toBe("Tk 1,234");
    expect(formatInvoiceMoney(1234)).not.toContain("৳");
  });
});

describe("generateInvoicePdf", () => {
  it("returns valid PDF bytes containing the order reference", async () => {
    const bytes = await generateInvoicePdf(sampleOrder);
    expect(bytes.byteLength).toBeGreaterThan(500);
    expect(String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])).toBe("%PDF");

    // Order ref is stored in PDF metadata as plaintext; body streams are compressed.
    const asLatin = Buffer.from(bytes).toString("latin1");
    expect(asLatin).toContain("SYL-261112-A3B");
    expect(asLatin).toContain("/Title");
    expect(asLatin).not.toContain("৳");
  }, 30_000);
});
