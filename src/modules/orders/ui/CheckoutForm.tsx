"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCartStore } from "@/modules/cart/cart-store";
import { formatPrice } from "@/shared/lib/money";
import { computeOrderTotals } from "@/shared/lib/totals";
import { divisions } from "@/shared/config/bd-locations";
import { getDeliveryEstimate } from "@/shared/config/delivery";

/* ─── helpers ───────────────────────────────────────────────────────── */

const BD_PHONE_RE = /^(?:\+?880|0)?1[3-9]\d{8}$/;

function validatePhone(val: string) {
  const cleaned = val.replace(/[\s\-()]/g, "");
  return BD_PHONE_RE.test(cleaned) ? "" : "Enter a valid Bangladeshi mobile number (01XXXXXXXXX)";
}

const fieldBase =
  "mt-1.5 w-full rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-3 text-sm text-[var(--color-dark)] outline-none transition-colors focus:border-[var(--color-primary)] focus:bg-white";

const fieldError =
  "mt-1.5 w-full rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-[var(--color-dark)] outline-none transition-colors focus:border-red-500 focus:bg-white";

function FieldWrap({
  label,
  htmlFor,
  error,
  children,
  hint,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-[var(--color-dark)]">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* ─── Line-item summary (compact, for sidebar) ───────────────────────── */
function CheckoutSummary({
  subtotal,
  deliveryCharge,
  total,
  district,
  upazila,
  shipmentCount,
}: {
  subtotal: number;
  deliveryCharge: number;
  total: number;
  district: string;
  upazila: string;
  shipmentCount: number;
}) {
  const { lines } = useCartStore();
  const estimate = district ? getDeliveryEstimate(district, upazila) : null;

  return (
    <aside className="h-fit rounded-2xl border border-[#e8eee4] bg-[var(--color-light)] p-5 sm:p-6 lg:sticky lg:top-24">
      <h2 className="text-lg font-bold text-[var(--color-dark)]">Order summary</h2>
      <p className="mt-1 text-sm text-gray-500">
        {lines.reduce((s, l) => s + l.qty, 0)} item{lines.reduce((s, l) => s + l.qty, 0) !== 1 ? "s" : ""}
        {shipmentCount > 1 ? ` · ${shipmentCount} shipments` : ""}
      </p>

      <ul className="mt-4 space-y-2 border-t border-[#d5ddd0] pt-4">
        {lines.map((line) => (
          <li
            key={`${line.productId}-${line.variantLabel}`}
            className="flex items-start justify-between gap-2 text-sm"
          >
            <span className="min-w-0 text-gray-600">
              <span className="block truncate font-medium text-[var(--color-dark)]">{line.name}</span>
              <span className="text-xs text-gray-500">
                {line.variantLabel} × {line.qty}
              </span>
            </span>
            <span className="shrink-0 font-semibold text-[var(--color-dark)]">
              {formatPrice(line.price * line.qty)}
            </span>
          </li>
        ))}
      </ul>

      {/* Totals */}
      <div className="mt-4 space-y-2 border-t border-[#d5ddd0] pt-4 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span className="font-semibold text-[var(--color-dark)]">{formatPrice(subtotal)}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Delivery{shipmentCount > 1 ? " (summed)" : ""}</span>
          <span className={`font-semibold ${deliveryCharge === 0 ? "text-green-600" : "text-[var(--color-dark)]"}`}>
            {deliveryCharge === 0 ? "FREE" : formatPrice(deliveryCharge)}
          </span>
        </div>
        {shipmentCount > 1 && (
          <p className="text-xs text-gray-500">
            Items may arrive in separate shipments.
          </p>
        )}
        {estimate && (
          <p className="text-xs text-gray-500">
            Estimated: {estimate}
          </p>
        )}
        <div className="flex justify-between border-t border-[#d5ddd0] pt-3 text-base font-bold text-[var(--color-dark)]">
          <span>Total</span>
          <span className="text-[var(--color-primary)]">{formatPrice(total)}</span>
        </div>
      </div>

      {/* COD badge */}
      <div className="mt-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2.5">
        <svg className="h-4 w-4 shrink-0 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        <p className="text-xs font-semibold text-green-700">Cash on Delivery — pay when you receive</p>
      </div>

      <p className="mt-3 text-xs leading-5 text-gray-500">
        We will call you to confirm your order before dispatch.
      </p>
    </aside>
  );
}

/* ─── Main CheckoutForm ────────────────────────────────────────────── */

interface FormState {
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  division: string;
  district: string;
  upazila: string;
  customer_address: string;
  order_note: string;
  honeypot: string; // hidden field, must stay empty
}

interface FieldErrors {
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  division?: string;
  district?: string;
  upazila?: string;
  customer_address?: string;
}

export default function CheckoutForm({
  signedIn,
}: {
  signedIn?: { name: string; phone: string; email: string | null } | null;
} = {}) {
  const router = useRouter();
  const { lines, clearCart } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending">("idle");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const locked = Boolean(signedIn);

  const [form, setForm] = useState<FormState>({
    customer_name: signedIn?.name ?? "",
    customer_phone: signedIn?.phone ?? "",
    customer_email: signedIn?.email ?? "",
    division: "",
    district: "",
    upazila: "",
    customer_address: "",
    order_note: "",
    honeypot: "",
  });

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    // Only redirect to cart if the cart is empty AND we are NOT mid-submission.
    // Without this guard, clearCart() empties the cart synchronously, which causes
    // this effect to fire and call router.replace("/cart"), racing against and
    // overriding the router.push("/checkout/success") called right after clearCart().
    if (mounted && lines.length === 0 && status === "idle") router.replace("/cart");
  }, [mounted, lines, status, router]);

  /* Derived district + upazila options from selected division */
  const districts = useMemo(() => {
    const div = divisions.find((d) => d.name === form.division);
    return div ? div.districts : [];
  }, [form.division]);

  const upazilas = useMemo(() => {
    const dist = districts.find((d) => d.name === form.district);
    return dist ? dist.upazilas : [];
  }, [districts, form.district]);

  /* Conservative estimate until address quote loads */
  const fallbackTotals = useMemo(
    () => computeOrderTotals(lines, form.district, form.upazila),
    [lines, form.district, form.upazila],
  );
  const [quote, setQuote] = useState<{
    deliveryCharge: number;
    subtotal: number;
    total: number;
    shipmentCount: number;
  } | null>(null);

  useEffect(() => {
    if (!form.district || !form.upazila || lines.length === 0) {
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    const linesParam = lines
      .map(
        (l) =>
          `${encodeURIComponent(l.slug)}:${encodeURIComponent(l.variantLabel)}:${l.qty}`,
      )
      .join(",");
    const url =
      `/api/checkout/delivery-quote?district=${encodeURIComponent(form.district)}` +
      `&upazila=${encodeURIComponent(form.upazila)}&lines=${linesParam}`;
    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          setQuote(null);
          return;
        }
        const data = (await res.json()) as {
          deliveryCharge: number;
          subtotal: number;
          total: number;
          shipmentCount: number;
        };
        setQuote({
          deliveryCharge: data.deliveryCharge,
          subtotal: data.subtotal,
          total: data.total,
          shipmentCount: data.shipmentCount,
        });
      })
      .catch(() => {
        if (!controller.signal.aborted) setQuote(null);
      });
    return () => controller.abort();
  }, [form.district, form.upazila, lines]);

  const totals = quote
    ? {
        subtotal: quote.subtotal,
        deliveryCharge: quote.deliveryCharge,
        total: quote.total,
        isFreeDelivery: quote.deliveryCharge === 0,
        remainingForFreeDelivery: 0,
        shipmentCount: quote.shipmentCount,
      }
    : { ...fallbackTotals, shipmentCount: 1 };

  // While sending, keep rendering the form (spinner state) even if cart was just cleared
  if (!mounted || (lines.length === 0 && status === "idle")) return <div className="min-h-[40vh]" aria-hidden="true" />;

  const set = (field: keyof FormState, value: string) => {
    setForm((f) => {
      // Reset downstream selects
      if (field === "division") return { ...f, division: value, district: "", upazila: "" };
      if (field === "district") return { ...f, district: value, upazila: "" };
      return { ...f, [field]: value };
    });
    // Clear error on change
    setFieldErrors((e) => ({ ...e, [field]: undefined }));
  };

  /* ── Validation ── */
  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!form.customer_name.trim()) errors.customer_name = "Full name is required.";
    const phoneErr = validatePhone(form.customer_phone);
    if (phoneErr) errors.customer_phone = phoneErr;
    if (!form.customer_email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customer_email))
      errors.customer_email = "Enter a valid email address.";
    if (!form.division) errors.division = "Please select a division.";
    if (!form.district) errors.district = "Please select a district.";
    if (!form.upazila) errors.upazila = "Please select an upazila / area.";
    if (!form.customer_address.trim() || form.customer_address.trim().length < 10)
      errors.customer_address = "Enter your full delivery address (house, road, area).";
    return errors;
  }

  /* ── Submit ── */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      // Scroll to first error
      const firstId = Object.keys(errors)[0];
      document.getElementById(firstId)?.focus();
      return;
    }

    setStatus("sending");

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: form.customer_name.trim(),
          customer_phone: form.customer_phone.trim(),
          customer_email: form.customer_email.trim(),
          division: form.division,
          district: form.district,
          upazila: form.upazila,
          customer_address: form.customer_address.trim(),
          order_note: form.order_note.trim(),
          honeypot: form.honeypot,
          lines,
        }),
      });

      // Never call res.json() blindly — empty/HTML/proxy bodies produce
      // "Unexpected end of JSON input" and hide the real HTTP failure.
      const rawBody = await res.text();
      let data: {
        error?: string;
        orderRef?: string;
        total?: number;
        deliveryCharge?: number;
        subtotal?: number;
        items?: { name: string; variantLabel: string; qty: number; price: number }[];
        invoiceToken?: string | null;
        shipmentCount?: number;
      };
      try {
        data = rawBody ? (JSON.parse(rawBody) as typeof data) : {};
      } catch {
        const snippet = rawBody.replace(/\s+/g, " ").trim().slice(0, 160);
        throw new Error(
          `Order API returned non-JSON (HTTP ${res.status}). ` +
            (snippet
              ? `Body starts with: ${snippet}`
              : "Empty response — check cPanel Node.js stderr / Passenger logs."),
        );
      }

      if (!res.ok) throw new Error(data.error || `Error ${res.status}`);

      // Store order details in sessionStorage for the success page
      sessionStorage.setItem(
        "sylotea_last_order",
        JSON.stringify({
          orderRef: data.orderRef,
          customerName: form.customer_name.trim(),
          customerEmail: form.customer_email.trim(),
          customerPhone: form.customer_phone.trim(),
          division: form.division,
          district: form.district,
          upazila: form.upazila,
          address: form.customer_address.trim(),
          orderNote: form.order_note.trim(),
          items: data.items,
          subtotal: data.subtotal ?? totals.subtotal,
          deliveryCharge: data.deliveryCharge ?? totals.deliveryCharge,
          total: data.total ?? totals.total,
          shipmentCount: data.shipmentCount ?? totals.shipmentCount,
          placedAt: new Date().toISOString(),
          invoiceToken: data.invoiceToken ?? null,
        }),
      );

      clearCart();
      router.push("/checkout/success");
    } catch (err) {
      // Store error for the dedicated error page, then redirect
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      try {
        sessionStorage.setItem(
          "sylotea_checkout_error",
          JSON.stringify({ message }),
        );
      } catch {
        /* sessionStorage unavailable — error page will show generic copy */
      }
      router.push("/checkout/error");
    }
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
      <form onSubmit={handleSubmit} noValidate className="space-y-6">

        {/* ── Section 1: Contact ── */}
        <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 sm:p-7">
          <h2 className="text-lg font-bold text-[var(--color-dark)]">Contact details</h2>
          <p className="mt-0.5 text-sm text-gray-500">
            {locked
              ? "Signed in — name, phone, and email are locked. You can still edit the delivery address."
              : "We will call you to confirm your order."}
          </p>

          <div className="mt-5 space-y-4">
            <FieldWrap label="Full name" htmlFor="customer_name" error={fieldErrors.customer_name}>
              <input
                id="customer_name"
                name="customer_name"
                value={form.customer_name}
                onChange={(e) => set("customer_name", e.target.value)}
                autoComplete="name"
                placeholder="Your full name"
                readOnly={locked}
                className={`${fieldErrors.customer_name ? fieldError : fieldBase}${locked ? " opacity-80" : ""}`}
              />
            </FieldWrap>

            <FieldWrap
              label="Mobile number"
              htmlFor="customer_phone"
              error={fieldErrors.customer_phone}
              hint="Format: 017XXXXXXXX"
            >
              <input
                id="customer_phone"
                name="customer_phone"
                type="tel"
                inputMode="tel"
                value={form.customer_phone}
                onChange={(e) => set("customer_phone", e.target.value)}
                autoComplete="tel"
                placeholder="017XXXXXXXX"
                readOnly={locked}
                className={`${fieldErrors.customer_phone ? fieldError : fieldBase}${locked ? " opacity-80" : ""}`}
              />
            </FieldWrap>

            <FieldWrap
              label="Email address"
              htmlFor="customer_email"
              error={fieldErrors.customer_email}
              hint="Order confirmation will be sent here."
            >
              <input
                id="customer_email"
                name="customer_email"
                type="email"
                inputMode="email"
                value={form.customer_email}
                onChange={(e) => set("customer_email", e.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
                readOnly={locked}
                className={`${fieldErrors.customer_email ? fieldError : fieldBase}${locked ? " opacity-80" : ""}`}
              />
            </FieldWrap>
          </div>
        </div>

        {/* ── Section 2: Delivery address ── */}
        <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 sm:p-7">
          <h2 className="text-lg font-bold text-[var(--color-dark)]">Delivery address</h2>
          <p className="mt-0.5 text-sm text-gray-500">Your delivery charge is calculated by district.</p>

          <div className="mt-5 space-y-4">
            {/* Division */}
            <FieldWrap label="Division" htmlFor="division" error={fieldErrors.division}>
              <select
                id="division"
                name="division"
                value={form.division}
                onChange={(e) => set("division", e.target.value)}
                className={fieldErrors.division ? fieldError : fieldBase}
              >
                <option value="">— Select division —</option>
                {divisions.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </FieldWrap>

            {/* District */}
            <FieldWrap label="District" htmlFor="district" error={fieldErrors.district}>
              <select
                id="district"
                name="district"
                value={form.district}
                onChange={(e) => set("district", e.target.value)}
                disabled={!form.division}
                className={`${fieldErrors.district ? fieldError : fieldBase} disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <option value="">— Select district —</option>
                {districts.map((d) => (
                  <option key={d.name} value={d.name}>
                    {d.name}
                  </option>
                ))}
              </select>
            </FieldWrap>

            {/* Upazila */}
            <FieldWrap label="Upazila / Thana" htmlFor="upazila" error={fieldErrors.upazila}>
              <select
                id="upazila"
                name="upazila"
                value={form.upazila}
                onChange={(e) => set("upazila", e.target.value)}
                disabled={!form.district}
                className={`${fieldErrors.upazila ? fieldError : fieldBase} disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <option value="">— Select upazila —</option>
                {upazilas.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </FieldWrap>

            {/* Delivery charge preview */}
            {form.district && (
              <div className="flex items-center gap-2 rounded-xl border border-[#e8eee4] bg-[var(--color-light)] px-4 py-2.5 text-sm">
                <svg className="h-4 w-4 text-[var(--color-primary)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                </svg>
                <span className="text-gray-600">
                  Delivery to <strong className="text-[var(--color-dark)]">{form.district}</strong>:{" "}
                  <strong className={totals.deliveryCharge === 0 ? "text-green-600" : "text-[var(--color-primary)]"}>
                    {totals.deliveryCharge === 0 ? "FREE" : formatPrice(totals.deliveryCharge)}
                  </strong>
                  {form.upazila && (
                    <span className="ml-1 text-gray-500">· {getDeliveryEstimate(form.district, form.upazila)}</span>
                  )}
                </span>
              </div>
            )}

            {/* Detailed address */}
            <FieldWrap
              label="Street / house address"
              htmlFor="customer_address"
              error={fieldErrors.customer_address}
              hint="House no, road no, area, landmark"
            >
              <textarea
                id="customer_address"
                name="customer_address"
                value={form.customer_address}
                onChange={(e) => set("customer_address", e.target.value)}
                rows={3}
                autoComplete="street-address"
                placeholder="House, road, area, landmark…"
                className={`${fieldErrors.customer_address ? fieldError : fieldBase} resize-y`}
              />
            </FieldWrap>

            {/* Order note */}
            <FieldWrap label="Order note (optional)" htmlFor="order_note">
              <textarea
                id="order_note"
                name="order_note"
                value={form.order_note}
                onChange={(e) => set("order_note", e.target.value)}
                rows={2}
                placeholder="Any special instructions for your order…"
                className={`${fieldBase} resize-y`}
              />
            </FieldWrap>
          </div>
        </div>

        {/* ── Section 3: Payment ── */}
        <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 sm:p-7">
          <h2 className="text-lg font-bold text-[var(--color-dark)]">Payment method</h2>

          <div className="mt-4 flex items-start gap-3 rounded-xl border-2 border-[var(--color-primary)] bg-[var(--color-light)] p-4">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[var(--color-primary)] bg-white">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-primary)]" />
            </span>
            <div>
              <p className="font-bold text-[var(--color-dark)]">Cash on Delivery (COD)</p>
              <p className="mt-0.5 text-sm text-gray-600">
                Pay in cash when your order arrives at your door. No advance payment needed.
              </p>
            </div>
          </div>
        </div>

        {/* Honeypot (hidden from humans, for bots) */}
        <input
          type="text"
          name="website"
          value={form.honeypot}
          onChange={(e) => set("honeypot", e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          style={{ position: "absolute", left: "-9999px", width: 1, height: 1, overflow: "hidden" }}
        />

        {/* ── Submit ── */}
        <div className="rounded-2xl border border-[#e8eee4] bg-white p-5 sm:p-7">
          {/* Mobile total preview */}
          <div className="mb-4 flex items-center justify-between lg:hidden">
            <div className="text-sm text-gray-500">
              <span>Subtotal </span>
              <span className="font-semibold text-[var(--color-dark)]">{formatPrice(totals.subtotal)}</span>
              {" + "}
              <span>Delivery </span>
              <span className={`font-semibold ${totals.deliveryCharge === 0 ? "text-green-600" : "text-[var(--color-dark)]"}`}>
                {totals.deliveryCharge === 0 ? "FREE" : formatPrice(totals.deliveryCharge)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={status === "sending"}
            className="btn-pill-primary btn-block relative"
          >
            {status === "sending" ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Placing order…
              </span>
            ) : (
              <span>
                Place order — {formatPrice(totals.total)}
              </span>
            )}
          </button>

          <p className="mt-3 text-center text-xs text-gray-500">
            By placing your order you agree to our{" "}
            <Link href="/delivery-policy" className="text-[var(--color-primary)] hover:underline">
              Delivery Policy
            </Link>{" "}
            and{" "}
            <Link href="/return-policy" className="text-[var(--color-primary)] hover:underline">
              Return Policy
            </Link>
            .
          </p>

          <Link
            href="/cart"
            className="mt-3 block text-center text-sm font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
          >
            ← Back to cart
          </Link>
        </div>
      </form>

      {/* ── Sidebar summary ── */}
      <CheckoutSummary
        subtotal={totals.subtotal}
        deliveryCharge={totals.deliveryCharge}
        total={totals.total}
        district={form.district}
        upazila={form.upazila}
        shipmentCount={totals.shipmentCount}
      />
    </div>
  );
}
