"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { site } from "@/shared/config/site";
import { ShopBreadcrumb } from "@/modules/catalog/ui/CheckoutChrome";

interface CheckoutError {
  message: string;
  retryAt?: string; // ISO string — used to tell the user when rate-limit clears
}

/* ─── Known error message patterns → user-friendly copy ─────────── */
const FRIENDLY_MESSAGES: Array<{ match: RegExp; title: string; body: string; canRetry: boolean }> = [
  {
    match: /too many requests/i,
    title: "Please slow down",
    body: "You've submitted several orders in quick succession. Please wait a minute before trying again.",
    canRetry: true,
  },
  {
    match: /email service not configured/i,
    title: "Service temporarily unavailable",
    body: "Our order confirmation system is undergoing maintenance. Please contact us directly via WhatsApp or phone to place your order.",
    canRetry: false,
  },
  {
    match: /could not process your order/i,
    title: "Something went wrong",
    body: "We couldn't complete your order at this moment. Please try again or contact us and we'll help you place it manually.",
    canRetry: true,
  },
  {
    match: /unexpected end of json|non-json|empty response|order api returned/i,
    title: "Server did not finish the order response",
    body: "The checkout request reached the server, but no usable reply came back (timeout, crash, or proxy error). Please try again. If it keeps failing, WhatsApp us — quote any Technical details shown below so we can check the Node.js logs.",
    canRetry: true,
  },
  {
    match: /product.*could not be found|invalid product/i,
    title: "Cart issue detected",
    body: "One or more items in your cart are no longer available. Please return to the shop and check your cart.",
    canRetry: false,
  },
  {
    match: /invalid.*size|invalid product size/i,
    title: "Cart issue detected",
    body: "An invalid product size was selected. Please return to the shop, refresh your cart, and try again.",
    canRetry: false,
  },
];

function getFriendlyError(raw: string) {
  for (const entry of FRIENDLY_MESSAGES) {
    if (entry.match.test(raw)) return entry;
  }
  return {
    title: "Order could not be placed",
    body: raw || "An unexpected error occurred. Please try again or contact us.",
    canRetry: true,
  };
}

export default function CheckoutErrorClient() {
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const raw = sessionStorage.getItem("sylotea_checkout_error");
      if (raw) {
        const parsed = JSON.parse(raw) as CheckoutError;
        setErrorMsg(parsed.message ?? "");
        sessionStorage.removeItem("sylotea_checkout_error");
      }
    } catch {
      /* ignore — show generic error */
    }
  }, []);

  if (!mounted) return <div className="min-h-[60vh]" aria-hidden="true" />;

  const friendly = getFriendlyError(errorMsg);
  const waPhone = site.contact.phone[0].replace(/[\s\-+]/g, "");
  const waLink = `https://wa.me/${waPhone}`;

  return (
    <>
      <ShopBreadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Cart", href: "/cart" },
          { label: "Checkout", href: "/checkout" },
          { label: "Order failed" },
        ]}
      />

      <div className="flex min-h-[60vh] items-center justify-center px-4 py-16 sm:py-24">
        <div className="w-full max-w-lg">

          {/* Error icon */}
          <div
            className="mx-auto mb-6 flex items-center justify-center rounded-full bg-red-100"
            style={{ width: "5rem", height: "5rem" }}
          >
            <svg className="h-9 w-9 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>

          {/* Heading */}
          <h1 className="text-center text-2xl font-bold text-[var(--color-dark)] sm:text-3xl">
            {friendly.title}
          </h1>

          {/* Error body */}
          <p className="mt-3 text-center text-gray-600 leading-relaxed">
            {friendly.body}
          </p>

          {/* Technical message (collapsed) */}
          {errorMsg && (
            <details className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-600">
              <summary className="cursor-pointer select-none font-semibold">Technical details</summary>
              <p className="mt-2 break-words font-mono">{errorMsg}</p>
            </details>
          )}

          {/* Action buttons */}
          <div className="mt-8 space-y-3">
            {friendly.canRetry && (
              <Link
                href="/checkout"
                className="btn-pill-primary flex w-full items-center justify-center gap-2 text-center"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Try again
              </Link>
            )}
            <Link href="/cart" className="btn-pill-outline flex w-full items-center justify-center gap-2 text-center">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              Return to cart
            </Link>
          </div>

          {/* Divider */}
          <div className="my-8 flex items-center gap-3">
            <span className="flex-1 border-t border-[#e8eee4]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Or contact us directly</span>
            <span className="flex-1 border-t border-[#e8eee4]" />
          </div>

          {/* Contact options */}
          <div className="space-y-2.5">
            <a
              href={waLink}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
            >
              <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              WhatsApp us to place your order
            </a>
            <a
              href={`tel:${site.contact.phone[0]}`}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm font-bold text-[var(--color-dark)] transition-colors hover:bg-white"
            >
              <svg className="h-5 w-5 text-[var(--color-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              Call us — {site.contact.phone[0]}
            </a>
          </div>

          {/* Back to home */}
          <p className="mt-6 text-center text-sm text-gray-500">
            <Link href="/" className="font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline">
              ← Back to home
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
