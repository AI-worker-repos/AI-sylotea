import { beforeEach, describe, expect, it, vi } from "vitest";
import type { InvoiceOrderData } from "@/modules/media/invoice-types";

const generateInvoicePdf = vi.fn();
const uploadPrivateFile = vi.fn();
const saveOrderInvoiceId = vi.fn();
const getOrderByRef = vi.fn();

vi.mock("@/modules/media/invoice-pdf", () => ({
  generateInvoicePdf: (...args: unknown[]) => generateInvoicePdf(...args),
}));

vi.mock("@/modules/media/img-host", () => ({
  uploadPrivateFile: (...args: unknown[]) => uploadPrivateFile(...args),
}));

vi.mock("@/modules/orders/repository", () => ({
  saveOrderInvoiceId: (...args: unknown[]) => saveOrderInvoiceId(...args),
  getOrderByRef: (...args: unknown[]) => getOrderByRef(...args),
}));

vi.mock("@/shared/config/env.server", () => ({
  imgApiKey: () => "test-img-key",
  dbHost: () => "localhost",
  dbUser: () => "test",
  dbPass: () => "test",
  dbName: () => "test",
}));

const sampleOrder: InvoiceOrderData = {
  orderRef: "SYL-261112-A3B",
  placedAt: new Date("2026-11-12T10:00:00+06:00"),
  customerName: "Test Customer",
  customerPhone: "01712345678",
  customerEmail: "test@example.com",
  division: "Sylhet",
  district: "Sylhet",
  upazila: "Sylhet Sadar",
  address: "Probaho 9",
  lines: [{ name: "Sylhet Tea", variantLabel: "250g", qty: 1, price: 450 }],
  subtotal: 450,
  deliveryCharge: 70,
  total: 520,
};

describe("createAndStoreInvoice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.resetModules();
  });

  it("saves the returned file id on success", async () => {
    generateInvoicePdf.mockResolvedValue(
      new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]),
    );
    uploadPrivateFile.mockResolvedValue("private-file-99");
    saveOrderInvoiceId.mockResolvedValue(true);

    const { createAndStoreInvoice } = await import(
      "@/modules/media/create-and-store-invoice"
    );
    const result = await createAndStoreInvoice(sampleOrder);

    expect(result).toEqual({ ok: true, invoiceId: "private-file-99" });
    expect(uploadPrivateFile).toHaveBeenCalledWith(
      expect.any(Uint8Array),
      "invoice-SYL-261112-A3B.pdf",
      "application/pdf",
      "test-img-key",
    );
    expect(saveOrderInvoiceId).toHaveBeenCalledWith(
      "SYL-261112-A3B",
      "private-file-99",
    );
  });

  it("returns pdf_generate failure without uploading", async () => {
    generateInvoicePdf.mockRejectedValue(new Error("font missing"));
    const { createAndStoreInvoice } = await import(
      "@/modules/media/create-and-store-invoice"
    );
    const result = await createAndStoreInvoice(sampleOrder);

    expect(result).toEqual({
      ok: false,
      stage: "pdf_generate",
      error: "font missing",
    });
    expect(uploadPrivateFile).not.toHaveBeenCalled();
    expect(saveOrderInvoiceId).not.toHaveBeenCalled();
  });

  it("returns pdf_upload failure without saving", async () => {
    generateInvoicePdf.mockResolvedValue(
      new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]),
    );
    uploadPrivateFile.mockRejectedValue(
      new Error("upload-file.php returned 401"),
    );
    const { createAndStoreInvoice } = await import(
      "@/modules/media/create-and-store-invoice"
    );
    const result = await createAndStoreInvoice(sampleOrder);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.stage).toBe("pdf_upload");
    }
    expect(saveOrderInvoiceId).not.toHaveBeenCalled();
  });

  it("returns invoice_id_save failure when no row is updated", async () => {
    generateInvoicePdf.mockResolvedValue(
      new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]),
    );
    uploadPrivateFile.mockResolvedValue("private-file-99");
    saveOrderInvoiceId.mockResolvedValue(false);

    const { createAndStoreInvoice } = await import(
      "@/modules/media/create-and-store-invoice"
    );
    const result = await createAndStoreInvoice(sampleOrder);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.stage).toBe("invoice_id_save");
    }
  });

  it("returns config failure when API key is missing", async () => {
    const { createAndStoreInvoice } = await import(
      "@/modules/media/create-and-store-invoice"
    );
    const result = await createAndStoreInvoice(sampleOrder, "");

    expect(result).toEqual({
      ok: false,
      stage: "config",
      error: "IMG_API_KEY missing",
    });
    expect(generateInvoicePdf).not.toHaveBeenCalled();
  });
});
