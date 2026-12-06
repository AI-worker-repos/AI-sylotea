"use client";

import { useState } from "react";
import Link from "next/link";
import { site } from "@/shared/config/site";
import LocalDateTime from "@/shared/ui/LocalDateTime";

/* ─── Status config ──────────────────────────────────────────────── */
const STATUS_CONFIG: Record<
  string,
  { label: string; labelBn: string; color: string; step: number }
> = {
  pending: {
    label: "Order Pending",
    labelBn: "অর্ডার পেন্ডিং — আমরা শীঘ্রই কল করব",
    color: "bg-yellow-100 text-yellow-800 border-yellow-200",
    step: 1,
  },
  confirmed: {
    label: "Confirmed",
    labelBn: "অর্ডার কনফার্ম হয়েছে",
    color: "bg-blue-100 text-blue-800 border-blue-200",
    step: 2,
  },
  processing: {
    label: "Processing",
    labelBn: "প্রস্তুত হচ্ছে",
    color: "bg-purple-100 text-purple-800 border-purple-200",
    step: 3,
  },
  shipped: {
    label: "Shipped",
    labelBn: "পাঠানো হয়েছে",
    color: "bg-orange-100 text-orange-800 border-orange-200",
    step: 4,
  },
  delivered: {
    label: "Delivered",
    labelBn: "ডেলিভারি সম্পন্ন",
    color: "bg-green-100 text-green-800 border-green-200",
    step: 5,
  },
  cancelled: {
    label: "Cancelled",
    labelBn: "বাতিল",
    color: "bg-red-100 text-red-800 border-red-200",
    step: 0,
  },
};

const STEPS = ["Pending", "Confirmed", "Processing", "Shipped", "Delivered"];

interface TrackResult {
  order_ref: string;
  status: string;
  district: string;
  division: string;
  created_at: string;
  lines: Array<{ product_name: string; variant_label: string; qty: number }>;
  shipmentCount?: number;
  shipments?: Array<{ shipmentIndex: number; status: string }>;
}

function WaIcon() {
  return (
    <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export default function TrackPage() {
  const [orderRef, setOrderRef] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackResult | null>(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  const waPhone = site.contact.phone[0].replace(/[\s\-+]/g, "");
  const waLink = `https://wa.me/${waPhone}`;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_ref: orderRef.trim(), phone: phone.trim() }),
      });
      const data = (await res.json()) as { error?: string } & Partial<TrackResult>;

      if (!res.ok || data.error) {
        setError(data.error ?? "Something went wrong. Please try again.");
      } else {
        setResult(data as TrackResult);
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const statusInfo = result ? (STATUS_CONFIG[result.status] ?? STATUS_CONFIG.pending) : null;

  const handleDownloadInvoice = async () => {
    if (!result) return;
    setInvoiceLoading(true);
    try {
      const res = await fetch("/api/track/invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_ref: result.order_ref, phone: phone.trim() }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        alert(data.error ?? "Could not generate invoice link. Please contact us.");
      } else {
        window.open(data.url, "_blank", "noreferrer");
      }
    } catch {
      alert("Network error. Please try again.");
    } finally {
      setInvoiceLoading(false);
    }
  };

  return (
    <main className="min-h-[70vh] py-12 px-4">
      <div className="mx-auto max-w-xl">

        {/* Page heading */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-[var(--color-dark)]">Track Your Order</h1>
          <p className="mt-2 text-gray-500 text-sm">
            Enter your order reference and phone number to see the latest status.
          </p>
        </div>

        {/* Form card */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#e8eee4] bg-white p-6 shadow-sm"
        >
          <div className="space-y-4">
            <div>
              <label
                htmlFor="track-ref"
                className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]"
              >
                Order Reference
              </label>
              <input
                id="track-ref"
                type="text"
                required
                placeholder="e.g. SYL-261017-A3B"
                value={orderRef}
                onChange={(e) => setOrderRef(e.target.value.toUpperCase())}
                className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm font-mono tracking-widest uppercase focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              />
              <p className="mt-1 text-xs text-gray-400">
                Found in your confirmation email or SMS.
              </p>
            </div>

            <div>
              <label
                htmlFor="track-phone"
                className="mb-1.5 block text-sm font-semibold text-[var(--color-dark)]"
              >
                Mobile Number
              </label>
              <input
                id="track-phone"
                type="tel"
                inputMode="tel"
                required
                placeholder="01XXXXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              />
              <p className="mt-1 text-xs text-gray-400">
                The phone number you placed the order with.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-pill-primary w-full disabled:opacity-60"
            >
              {loading ? "Checking…" : "Track Order"}
            </button>
          </div>
        </form>

        {/* Result card */}
        {result && statusInfo && (
          <div className="mt-6 rounded-2xl border border-[#e8eee4] bg-white p-6 shadow-sm space-y-5">

            {/* Order ref + status */}
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Order Reference
                </p>
                <p className="mt-0.5 font-mono text-lg font-bold tracking-widest text-[var(--color-dark)]">
                  {result.order_ref}
                </p>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${statusInfo.color}`}
              >
                {statusInfo.label}
              </span>
            </div>

            {/* BD language status message */}
            <div className="rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm text-[var(--color-dark)]">
              {statusInfo.labelBn}
            </div>

            {/* Progress bar (not shown for cancelled) */}
            {result.status !== "cancelled" && (
              <div>
                <div className="mb-2 flex justify-between text-[0.65rem] font-semibold uppercase tracking-wider text-gray-400">
                  {STEPS.map((s) => (
                    <span key={s}>{s}</span>
                  ))}
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#e8eee4]">
                  <div
                    className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-500"
                    style={{
                      width: `${Math.min(100, ((statusInfo.step - 1) / (STEPS.length - 1)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Multi-store: Shipment N of M (never name the store) */}
            {(result.shipmentCount ?? 0) > 1 && result.shipments && (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Shipments
                </p>
                <ul className="space-y-2">
                  {result.shipments.map((s) => {
                    const shipInfo = STATUS_CONFIG[s.status] ?? STATUS_CONFIG.pending;
                    return (
                      <li
                        key={s.shipmentIndex}
                        className="flex items-center justify-between rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-2.5 text-sm"
                      >
                        <span className="font-semibold text-[var(--color-dark)]">
                          Shipment {s.shipmentIndex} of {result.shipmentCount}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[0.65rem] font-bold ${shipInfo.color}`}
                        >
                          {shipInfo.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Items */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                Items Ordered
              </p>
              <ul className="divide-y divide-[#e8eee4] text-sm">
                {result.lines.map((line, i) => (
                  <li key={i} className="flex justify-between py-2 text-gray-700">
                    <span>
                      {line.product_name}
                      <span className="ml-1 text-xs text-gray-400">({line.variant_label})</span>
                    </span>
                    <span className="font-semibold">×{line.qty}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Area + date */}
            <div className="text-xs text-gray-400 space-y-1">
              <p>
                <span className="font-semibold text-gray-600">Delivery area:</span>{" "}
                {result.division}
              </p>
              <p>
                <span className="font-semibold text-gray-600">Order placed:</span>{" "}
                <LocalDateTime value={result.created_at} />
              </p>
            </div>

            {/* WhatsApp support */}
            <a
              href={`${waLink}?text=${encodeURIComponent(`Hi! I'm enquiring about my order: ${result.order_ref}`)}`}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
            >
              <WaIcon />
              WhatsApp us about this order
            </a>

            {/* Invoice download */}
            <button
              type="button"
              onClick={handleDownloadInvoice}
              disabled={invoiceLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-primary)] bg-[var(--color-light)] px-4 py-3 text-sm font-bold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)] hover:text-white disabled:opacity-60"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              {invoiceLoading ? "Generating…" : "Download PDF Invoice"}
            </button>
          </div>
        )}

        {/* Bottom help */}
        {!result && (
          <p className="mt-6 text-center text-xs text-gray-400">
            Can&apos;t find your order?{" "}
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[var(--color-primary)] hover:underline"
            >
              WhatsApp us
            </a>{" "}
            or{" "}
            <Link href="/contact" className="font-semibold text-[var(--color-primary)] hover:underline">
              contact us
            </Link>
            .
          </p>
        )}
      </div>
    </main>
  );
}
