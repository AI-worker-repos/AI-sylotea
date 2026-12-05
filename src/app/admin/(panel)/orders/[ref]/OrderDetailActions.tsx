"use client";

import { useState, useRef } from "react";
import type { OrderStatus } from "@/shared/db/schema";

interface Props {
  orderRef: string;
  currentStatus: OrderStatus;
  currentAdminNote: string;
  /** ID of the auto-generated COD invoice PDF stored on img.sylotea.com */
  invoiceId: string | null;
  /** ID of the payment receipt uploaded by admin */
  receiptId: string | null;
  /** Current payment status: 'unpaid' or 'paid' */
  paymentStatus: "unpaid" | "paid";
  statuses: readonly OrderStatus[];
  statusLabel: Record<OrderStatus, string>;
  /** Hide COD invoice/receipt UI for in-store sales */
  saleChannel?: "online" | "offline";
  /** Super Admin only: mark paid, upload receipt, regenerate invoice */
  canManagePayment?: boolean;
}

export default function OrderDetailActions({
  orderRef,
  currentStatus,
  currentAdminNote,
  invoiceId: initialInvoiceId,
  receiptId: initialReceiptId,
  paymentStatus: initialPaymentStatus,
  statuses,
  statusLabel,
  saleChannel = "online",
  canManagePayment = true,
}: Props) {
  const isOffline = saleChannel === "offline";
  const [status, setStatus] = useState<OrderStatus>(currentStatus);
  const [adminNote, setAdminNote] = useState(currentAdminNote);

  // Invoice state
  const [invoiceId, setInvoiceId] = useState<string | null>(initialInvoiceId);
  const [invoiceDownloading, setInvoiceDownloading] = useState(false);
  const [invoiceGenerating, setInvoiceGenerating] = useState(false);
  const [invoiceMsg, setInvoiceMsg] = useState<string | null>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  // Receipt / payment state
  const [receiptId, setReceiptId] = useState<string | null>(initialReceiptId);
  const [paymentStatus, setPaymentStatus] = useState<"unpaid" | "paid">(initialPaymentStatus);
  const [paymentNote, setPaymentNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [receiptDownloading, setReceiptDownloading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Status update state
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [savingStatus, setSavingStatus] = useState(false);

  /* ── Update status + admin note ── */
  async function handleSaveStatus() {
    setSavingStatus(true);
    setStatusMsg(null);
    setStatusError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderRef}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, admin_note: adminNote }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatusError(data.error ?? "Failed to update. Please try again.");
      } else {
        setStatusMsg("Order updated successfully.");
      }
    } catch {
      setStatusError("Network error. Please try again.");
    } finally {
      setSavingStatus(false);
    }
  }

  /* ── Download invoice (auto-generated PDF) ── */
  async function handleDownloadInvoice() {
    setInvoiceDownloading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderRef}/invoice/download`);
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        alert(data.error ?? "Could not generate invoice download link.");
      } else {
        window.open(data.url, "_blank", "noreferrer");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setInvoiceDownloading(false);
    }
  }

  /* ── Generate / retry invoice from persisted order lines ── */
  async function handleGenerateInvoice() {
    setInvoiceGenerating(true);
    setInvoiceMsg(null);
    setInvoiceError(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderRef}/invoice`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        invoice_id?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.invoice_id) {
        setInvoiceError(data.error ?? "Could not generate invoice. Please try again.");
      } else {
        setInvoiceId(data.invoice_id);
        setInvoiceMsg("Invoice generated and attached.");
      }
    } catch {
      setInvoiceError("Network error. Please try again.");
    } finally {
      setInvoiceGenerating(false);
    }
  }

  /* ── Upload payment receipt ── */
  async function handleReceiptUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadMsg(null);
    setUploadError(null);

    const formData = new FormData();
    formData.append("file", file);
    if (paymentNote.trim()) {
      formData.append("payment_note", paymentNote.trim());
    }

    try {
      const res = await fetch(`/api/admin/orders/${orderRef}/receipt`, {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { ok?: boolean; receipt_id?: string; error?: string };
      if (!res.ok || !data.ok) {
        setUploadError(data.error ?? "Upload failed. Please try again.");
      } else {
        setReceiptId(data.receipt_id ?? null);
        setPaymentStatus("paid");
        setPaymentNote("");
        setUploadMsg("Receipt uploaded. Order marked as paid.");
      }
    } catch {
      setUploadError("Network error during upload.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  /* ── Download payment receipt ── */
  async function handleDownloadReceipt() {
    setReceiptDownloading(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderRef}/receipt/download`);
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        alert(data.error ?? "Could not generate download link.");
      } else {
        window.open(data.url, "_blank", "noreferrer");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setReceiptDownloading(false);
    }
  }

  return (
    <div className="space-y-4">

      {/* ── Status update card ── */}
      <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
        <h3 className="mb-4 font-bold text-[var(--color-dark)]">Update Order</h3>

        <div className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-400">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-3 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {statusLabel[s]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-400">
              Admin Note (internal)
            </label>
            <textarea
              value={adminNote}
              onChange={(e) => setAdminNote(e.target.value)}
              rows={3}
              placeholder="Notes visible only to you…"
              className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-3 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none resize-none"
            />
          </div>

          {statusMsg && (
            <p className="rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
              {statusMsg}
            </p>
          )}
          {statusError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {statusError}
            </p>
          )}

          <button
            type="button"
            onClick={handleSaveStatus}
            disabled={savingStatus}
            className="btn-pill-primary w-full disabled:opacity-60"
          >
            {savingStatus ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>

      {/* ── Invoice card (auto-generated PDF) — online COD only ── */}
      {!isOffline && <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
        <h3 className="mb-3 font-bold text-[var(--color-dark)]">COD Invoice</h3>

        {invoiceId ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-green-700">
              <svg className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Auto-generated invoice attached
            </div>
            <button
              type="button"
              onClick={handleDownloadInvoice}
              disabled={invoiceDownloading}
              className="btn-pill-outline w-full disabled:opacity-60"
            >
              {invoiceDownloading ? "Generating link…" : "Download PDF Invoice"}
            </button>
            {canManagePayment && (
              <button
                type="button"
                onClick={handleGenerateInvoice}
                disabled={invoiceGenerating}
                className="w-full rounded-full border border-[#e8eee4] bg-[var(--color-light)] px-4 py-2.5 text-sm font-semibold text-[var(--color-dark)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:opacity-60"
              >
                {invoiceGenerating ? "Regenerating…" : "Regenerate Invoice"}
              </button>
            )}
            <p className="text-xs text-gray-300 text-center">Download link expires in 5 minutes</p>
          </div>
        ) : canManagePayment ? (
          <div className="space-y-2">
            <p className="text-xs text-gray-400">
              No invoice was generated for this order. This may happen if PDF generation or upload failed when the order was placed. You can retry from the saved order lines.
            </p>
            <button
              type="button"
              onClick={handleGenerateInvoice}
              disabled={invoiceGenerating}
              className="btn-pill-primary w-full disabled:opacity-60"
            >
              {invoiceGenerating ? "Generating…" : "Generate Invoice"}
            </button>
          </div>
        ) : (
          <p className="text-xs text-gray-400">
            No invoice on file. Ask a Super Admin to generate one.
          </p>
        )}
        {invoiceMsg && (
          <p className="mt-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
            {invoiceMsg}
          </p>
        )}
        {invoiceError && (
          <p className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {invoiceError}
          </p>
        )}
      </div>}

      {/* ── Payment receipt card — online COD only ── */}
      {!isOffline && <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-bold text-[var(--color-dark)]">Payment Receipt</h3>
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
              paymentStatus === "paid"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-yellow-200 bg-yellow-50 text-yellow-700"
            }`}
          >
            {paymentStatus === "paid" ? "Paid" : "Unpaid (COD)"}
          </span>
        </div>

        {canManagePayment && receiptId && (
          <div className="mb-3 space-y-2">
            <p className="text-xs text-gray-400">A payment receipt is attached to this order.</p>
            <button
              type="button"
              onClick={handleDownloadReceipt}
              disabled={receiptDownloading}
              className="btn-pill-outline w-full disabled:opacity-60"
            >
              {receiptDownloading ? "Generating link…" : "Download Receipt"}
            </button>
            <p className="text-xs text-gray-300 text-center">Link expires in 5 minutes</p>
          </div>
        )}

        {!canManagePayment && (
          <p className="text-xs text-gray-400">
            Only Super Admin can mark COD as paid or manage payment receipts.
          </p>
        )}

        {canManagePayment && (
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400">
              {receiptId ? "Replace Receipt" : "Upload Receipt"}
            </label>
            <p className="text-xs text-gray-400">
              Upload proof of payment (cash receipt, bKash screenshot, etc.). This marks the order as <strong>Paid</strong>.
            </p>

            <input
              type="text"
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              placeholder="Payment note: e.g. Cash, bKash, Nagad…"
              maxLength={200}
              className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-3 py-2 text-xs focus:border-[var(--color-primary)] focus:outline-none"
            />

            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.docx,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp"
              onChange={handleReceiptUpload}
              disabled={uploading}
              className="w-full rounded-xl border border-dashed border-[#e8eee4] bg-[var(--color-light)] px-3 py-2.5 text-xs text-gray-500 file:mr-3 file:rounded-full file:border-0 file:bg-[var(--color-primary)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:opacity-90 disabled:opacity-60"
            />
            {uploading && <p className="text-xs text-gray-400">Uploading…</p>}
            {uploadMsg && (
              <p className="rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
                {uploadMsg}
              </p>
            )}
            {uploadError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {uploadError}
              </p>
            )}
            <p className="text-xs text-gray-300">PDF, image, or document. Max 20 MB. Stored privately.</p>
          </div>
        )}
      </div>}

      {isOffline && (
        <div className="rounded-2xl border border-[#e8eee4] bg-[var(--color-light)] p-5 text-sm text-gray-600">
          <p className="font-semibold text-[var(--color-dark)]">Offline sale</p>
          <p className="mt-1 text-xs text-gray-500">
            Recorded as paid at the counter. Cancelling restores counted stock.
            COD invoice and payment-receipt tools apply to online orders only.
          </p>
        </div>
      )}
    </div>
  );
}
