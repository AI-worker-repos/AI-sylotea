"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { formatPrice } from "@/shared/lib/money";
import { site } from "@/shared/config/site";
import { ShopBreadcrumb, ShopSteps } from "@/modules/catalog/ui/CheckoutChrome";
import LocalDateTime from "@/shared/ui/LocalDateTime";

/* ─── Types ─────────────────────────────────────────────────────── */

interface OrderItem {
  name: string;
  variantLabel: string;
  qty: number;
  price: number;
}

interface LastOrder {
  orderRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  division: string;
  district: string;
  upazila: string;
  address: string;
  orderNote?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  shipmentCount?: number;
  placedAt: string;
  /** HMAC-signed token for the customer invoice download (24-hour TTL) */
  invoiceToken?: string;
}

/* ─── Helpers ────────────────────────────────────────────────────── */

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };
  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Copied!" : "Copy order reference"}
      className="ml-2 inline-flex items-center gap-1 rounded-full border border-[var(--color-primary)] px-3 py-1 text-xs font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)] hover:text-white active:scale-95"
    >
      {copied ? (
        <>
          <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          Copied!
        </>
      ) : (
        <>
          <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          Copy
        </>
      )}
    </button>
  );
}

/* ─── WhatsApp icon ─────────────────────────────────────────────── */
function WaIcon() {
  return (
    <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

/* ─── Generic fallback (no sessionStorage data) ─────────────────── */
function GenericSuccess({ waLink }: { waLink: string }) {
  return (
    <>
      <ShopBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Cart", href: "/cart" },
          { label: "Checkout", href: "/checkout" },
          { label: "Confirmed" },
        ]}
      />
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-20">
        <div className="max-w-md w-full text-center">
          {/* Success icon */}
          <div
            className="mx-auto mb-6 flex items-center justify-center rounded-full bg-[var(--color-primary)]"
            style={{ width: "5rem", height: "5rem" }}
          >
            <svg className="h-10 w-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h1 className="text-3xl font-bold text-[var(--color-dark)]">Order Placed!</h1>
          <p className="mt-3 text-gray-600 leading-relaxed">
            Thank you for your order from SyloTea. A confirmation email has been sent to you. We will call you shortly to confirm delivery.
          </p>

          {/* COD badge */}
          <div className="mx-auto mt-5 flex max-w-xs items-center justify-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5">
            <svg className="h-4 w-4 shrink-0 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span className="text-xs font-semibold text-green-700">Cash on Delivery — pay when your parcel arrives</span>
          </div>

          <p className="mt-5 text-sm text-gray-500">
            Questions?{" "}
            <a href={waLink} target="_blank" rel="noreferrer" className="font-semibold text-[var(--color-primary)] hover:underline">
              WhatsApp us
            </a>{" "}
            or call{" "}
            <a href={`tel:${site.contact.phone[0]}`} className="font-semibold text-[var(--color-primary)] hover:underline">
              {site.contact.phone[0]}
            </a>
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href="/" className="btn-pill-primary">Back to Home</Link>
            <Link href="/shop" className="btn-pill-outline">Continue Shopping</Link>
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── Main export ────────────────────────────────────────────────── */

export default function SuccessClient() {
  const [order, setOrder] = useState<LastOrder | null>(null);
  const [mounted, setMounted] = useState(false);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = sessionStorage.getItem("sylotea_last_order");
      if (raw) {
        setOrder(JSON.parse(raw) as LastOrder);
        // Keep for back-button revisit; clear after 30 min
        setTimeout(() => sessionStorage.removeItem("sylotea_last_order"), 30 * 60 * 1000);
      }
    } catch {
      /* parse error → show generic state */
    }
  }, []);

  // Prevent flash of wrong content during hydration
  if (!mounted) return <div className="min-h-[60vh]" aria-hidden="true" />;

  const waPhone = site.contact.phone[0].replace(/[\s\-+]/g, "");
  const waLink = `https://wa.me/${waPhone}`;

  if (!order) return <GenericSuccess waLink={waLink} />;

  const firstName = order.customerName.split(" ")[0];
  const handlePrintInvoice = () => {
    const printClass = "print-order-receipt";
    const cleanup = () => document.documentElement.classList.remove(printClass);

    document.documentElement.classList.add(printClass);
    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
  };

  const handleDownloadInvoice = async () => {
    const token = order.invoiceToken;
    if (!token) {
      alert("Invoice not available yet. Please contact us if you need it.");
      return;
    }
    setInvoiceLoading(true);
    try {
      const res = await fetch(`/api/orders/invoice?token=${encodeURIComponent(token)}`);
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
    <>
      <ShopBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Cart", href: "/cart" },
          { label: "Checkout", href: "/checkout" },
          { label: "Confirmed" },
        ]}
      />

      <div id="order-receipt-print" className="hidden print:block">
        <article className="order-receipt-print">
          <header className="receipt-print-header">
            <div>
              <a href={site.url} className="receipt-print-logo-link">
                <Image
                  src="https://img.sylotea.com/uploads/main/2026/11/0805dc3efc218fa061341cf766df0cba.webp"
                  alt={site.name}
                  width={170}
                  height={77}
                  unoptimized
                  className="receipt-print-logo"
                />
              </a>
              <p className="receipt-print-store-contact">
                {site.contact.address.bd}<br />
                {site.contact.phone[0]} · {site.contact.email[0]}<br />
                {site.url}
              </p>
            </div>
            <div className="receipt-print-heading">
              <h1>Order Invoice</h1>
              <p><strong>Order reference</strong><br />{order.orderRef}</p>
              <p><strong>Order date</strong><br /><LocalDateTime value={order.placedAt} dateStyle="long" /></p>
            </div>
          </header>

          <div className="receipt-print-status">
            <strong>Order confirmed</strong>
            <span>Payment: Cash on Delivery</span>
          </div>

          <section className="receipt-print-customer">
            <div>
              <h2>Customer</h2>
              <p>{order.customerName}<br />{order.customerPhone}<br />{order.customerEmail}</p>
            </div>
            <div>
              <h2>Delivery address</h2>
              <p>{order.address}<br />{order.upazila}, {order.district}, {order.division}</p>
              {order.orderNote && <p><strong>Delivery note:</strong> {order.orderNote}</p>}
            </div>
          </section>

          <table className="receipt-print-items">
            <thead>
              <tr>
                <th>Item</th>
                <th>Unit price</th>
                <th>Qty</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={`${item.name}-${item.variantLabel}-${index}`}>
                  <td>{item.name}<span>{item.variantLabel}</span></td>
                  <td>{formatPrice(item.price)}</td>
                  <td>{item.qty}</td>
                  <td>{formatPrice(item.price * item.qty)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <table className="receipt-print-totals">
            <tbody>
              <tr>
                <th>Subtotal</th>
                <td>{formatPrice(order.subtotal)}</td>
              </tr>
              <tr>
                <th>Delivery charge</th>
                <td>{order.deliveryCharge === 0 ? "FREE" : formatPrice(order.deliveryCharge)}</td>
              </tr>
              <tr className="receipt-print-grand-total">
                <th>Total due on delivery</th>
                <td>{formatPrice(order.total)}</td>
              </tr>
            </tbody>
          </table>

          <footer className="receipt-print-footer">
            Thank you for ordering from SyloTea. We will call you to confirm your order.
          </footer>
        </article>
      </div>

      <section className="py-8 sm:py-12 print:py-4">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-6">

          {/* Step indicator — hidden in print */}
          <div className="mb-6 print:hidden">
            <ShopSteps current="confirmation" />
          </div>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">

            {/* ── Left column ── */}
            <div className="space-y-5">

              {/* ── Confirmation header card ── */}
              <div className="rounded-2xl border border-[#e8eee4] bg-white p-6 sm:p-8 text-center print:border-none print:p-0 print:text-left">

                {/* Success checkmark icon */}
                <div
                  className="mx-auto mb-5 flex items-center justify-center rounded-full bg-[var(--color-primary)] print:hidden"
                  style={{ width: "4.5rem", height: "4.5rem" }}
                >
                  <svg className="h-9 w-9 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                </div>

                <h1 className="text-2xl font-bold text-[var(--color-dark)] sm:text-3xl">
                  Order confirmed, {firstName}!
                </h1>
                <p className="mt-2 text-gray-600">
                  We&apos;ve received your order and will call you shortly to confirm delivery.
                </p>

                {/* Order reference */}
                <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-5 py-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">Order reference</p>
                    <p className="mt-0.5 text-xl font-bold tracking-widest text-[var(--color-dark)]">{order.orderRef}</p>
                  </div>
                  <span className="print:hidden">
                    <CopyButton text={order.orderRef} />
                  </span>
                </div>

                {/* Placed at */}
                <p className="mt-3 text-xs text-gray-400">
                  Placed on <LocalDateTime value={order.placedAt} dateStyle="long" />
                </p>

                {/* Confirmation sent */}
                <p className="mt-2 text-sm text-gray-500">
                  A confirmation email was sent to{" "}
                  <span className="font-semibold text-[var(--color-dark)]">{order.customerEmail}</span>
                </p>

                {/* COD badge */}
                <div className="mx-auto mt-4 flex max-w-xs items-center justify-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5">
                  <svg className="h-4 w-4 shrink-0 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span className="text-xs font-semibold text-green-700">Cash on Delivery — pay when your parcel arrives</span>
                </div>
              </div>

              {/* ── Items ordered ── */}
              <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 sm:p-6">
                <h2 className="mb-1 font-bold text-[var(--color-dark)]">Items ordered</h2>
                {(order.shipmentCount ?? 1) > 1 && (
                  <p className="mb-4 text-sm text-gray-500">
                    Your order has {order.shipmentCount} shipments — they may arrive separately.
                  </p>
                )}
                {(order.shipmentCount ?? 1) <= 1 && <div className="mb-4" />}
                <ul className="divide-y divide-[#e8eee4]" role="list">
                  {order.items.map((item, i) => (
                    <li key={i} className="flex items-start justify-between gap-3 py-3 text-sm">
                      {/* Item number bubble */}
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-light)] text-[0.65rem] font-bold text-[var(--color-dark)]">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-[var(--color-dark)]">{item.name}</span>
                        <span className="text-xs text-gray-500">{item.variantLabel} &times; {item.qty}</span>
                      </span>
                      <span className="shrink-0 font-bold text-[var(--color-dark)]">
                        {formatPrice(item.price * item.qty)}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Order totals */}
                <div className="mt-3 space-y-1.5 border-t border-[#e8eee4] pt-3 text-sm">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span className="font-semibold">{formatPrice(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery charge</span>
                    <span className={`font-semibold ${order.deliveryCharge === 0 ? "text-green-600" : ""}`}>
                      {order.deliveryCharge === 0 ? "FREE" : formatPrice(order.deliveryCharge)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#e8eee4] pt-2.5 text-base font-bold text-[var(--color-dark)]">
                    <span>Total (Cash on Delivery)</span>
                    <span className="text-[var(--color-primary)]">{formatPrice(order.total)}</span>
                  </div>
                </div>
              </div>

              {/* ── Delivery details ── */}
              <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 sm:p-6">
                <h2 className="mb-3 font-bold text-[var(--color-dark)]">Delivery details</h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[var(--color-dark)] min-w-[4.5rem]">Name</dt>
                    <dd className="text-gray-600">{order.customerName}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[var(--color-dark)] min-w-[4.5rem]">Phone</dt>
                    <dd className="text-gray-600">{order.customerPhone}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[var(--color-dark)] min-w-[4.5rem]">Email</dt>
                    <dd className="text-gray-600 break-all">{order.customerEmail}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[var(--color-dark)] min-w-[4.5rem]">Area</dt>
                    <dd className="text-gray-600">{order.upazila}, {order.district}, {order.division}</dd>
                  </div>
                  <div className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold text-[var(--color-dark)] min-w-[4.5rem]">Address</dt>
                    <dd className="text-gray-600">{order.address}</dd>
                  </div>
                  {order.orderNote && (
                    <div className="flex flex-wrap gap-x-2">
                      <dt className="font-semibold text-[var(--color-dark)] min-w-[4.5rem]">Note</dt>
                      <dd className="text-gray-600">{order.orderNote}</dd>
                    </div>
                  )}
                </dl>
              </div>

              {/* ── CTA buttons ── */}
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap print:hidden">
                <Link href="/" className="btn-pill-primary text-center">Back to Home</Link>
                <Link href="/shop" className="btn-pill-outline text-center">Continue Shopping</Link>
                <Link
                  href="/track"
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#e8eee4] bg-[var(--color-light)] px-6 py-3 text-sm font-semibold text-[var(--color-dark)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] text-center"
                >
                  Track Order
                </Link>
                {order.invoiceToken && (
                  <button
                    type="button"
                    onClick={handleDownloadInvoice}
                    disabled={invoiceLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--color-primary)] bg-[var(--color-light)] px-6 py-3 text-sm font-semibold text-[var(--color-primary)] transition-colors hover:bg-[var(--color-primary)] hover:text-white disabled:opacity-60"
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    {invoiceLoading ? "Generating…" : "Download PDF Invoice"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePrintInvoice}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#e8eee4] bg-[var(--color-light)] px-6 py-3 text-sm font-semibold text-[var(--color-dark)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  Print page receipt
                </button>
              </div>
            </div>

            {/* ── Right: Support sidebar ── */}
            <aside className="h-fit space-y-4 lg:sticky lg:top-24 print:hidden">

              {/* WhatsApp / call */}
              <div className="rounded-2xl border border-[#e8eee4] bg-white p-5">
                <h3 className="font-bold text-[var(--color-dark)]">Need help?</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Quote your reference <strong>{order.orderRef}</strong> when you contact us.
                </p>
                <div className="mt-4 space-y-2.5">
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
                  >
                    <WaIcon />
                    WhatsApp us
                  </a>
                  <a
                    href={`tel:${site.contact.phone[0]}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm font-bold text-[var(--color-dark)] transition-colors hover:bg-white"
                  >
                    <svg className="h-5 w-5 text-[var(--color-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    {site.contact.phone[0]}
                  </a>
                  <a
                    href={`mailto:${site.contact.email[0]}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm font-bold text-[var(--color-dark)] transition-colors hover:bg-white"
                  >
                    <svg className="h-5 w-5 text-[var(--color-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {site.contact.email[0]}
                  </a>
                </div>
              </div>

              {/* What happens next */}
              <div className="rounded-2xl border border-[#e8eee4] bg-[var(--color-light)] p-5 text-sm">
                <h3 className="mb-3 font-bold text-[var(--color-dark)]">What happens next?</h3>
                <ol className="space-y-3 text-gray-600" role="list">
                  {[
                    "We call you to confirm your order and delivery details.",
                    "Your order is packed and dispatched from Sylhet.",
                    "You receive your parcel and pay the delivery person in cash.",
                  ].map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-[0.65rem] font-bold text-white">
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Policy links */}
              <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 text-sm">
                <h3 className="mb-2 font-bold text-[var(--color-dark)]">Useful links</h3>
                <ul className="space-y-2 text-gray-600">
                  <li>
                    <Link href="/delivery-policy" className="flex items-center gap-1.5 hover:text-[var(--color-primary)]">
                      <svg className="h-3.5 w-3.5 text-[var(--color-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                      Delivery Policy
                    </Link>
                  </li>
                  <li>
                    <Link href="/return-policy" className="flex items-center gap-1.5 hover:text-[var(--color-primary)]">
                      <svg className="h-3.5 w-3.5 text-[var(--color-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                      Return Policy
                    </Link>
                  </li>
                  <li>
                    <Link href="/contact" className="flex items-center gap-1.5 hover:text-[var(--color-primary)]">
                      <svg className="h-3.5 w-3.5 text-[var(--color-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                      Contact Us
                    </Link>
                  </li>
                </ul>
              </div>
            </aside>

          </div>
        </div>
      </section>
    </>
  );
}
