"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCartStore } from "@/modules/cart/cart-store";
import { computeOrderTotals } from "@/shared/lib/totals";
import CartLineItem from "@/modules/cart/ui/CartLineItem";
import FreeDeliveryProgress from "@/modules/cart/ui/FreeDeliveryProgress";
import OrderSummary from "@/modules/cart/ui/OrderSummary";

export default function CartClient() {
  const { lines, removeLine } = useCartStore();
  const [mounted, setMounted] = useState(false);
  const [removedNotice, setRemovedNotice] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted || lines.length === 0) return;
    const slugs = [...new Set(lines.map((l) => l.slug))];
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/catalog/availability?slugs=${encodeURIComponent(slugs.join(","))}`,
        );
        if (!res.ok) return;
        const data = (await res.json()) as { live?: string[] };
        const live = new Set(data.live ?? []);
        let removed = false;
        for (const line of lines) {
          if (!live.has(line.slug)) {
            removeLine(line.productId, line.variantLabel);
            removed = true;
          }
        }
        if (!cancelled && removed) setRemovedNotice(true);
      } catch {
        /* ignore — checkout still validates server-side */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [mounted, lines, removeLine]);

  if (!mounted) return <div className="min-h-[40vh]" aria-hidden="true" />;

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#e8eee4] bg-white px-6 py-14 text-center sm:py-16">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-light)] text-[var(--color-primary)]">
          <svg width={30} height={30} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-[var(--color-dark)]">Your cart is empty</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-gray-500">
          Browse tea, spices, and other pantry staples, then come back here to review your order.
        </p>
        <Link href="/shop" className="btn-pill-primary mt-6">
          Start shopping
        </Link>
      </div>
    );
  }

  const totals = computeOrderTotals(lines);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
      <div>
        {removedNotice && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Some items are no longer available and were removed from your cart.
          </div>
        )}
        {/* Free delivery progress */}
        <div className="mb-4 rounded-2xl border border-[#e8eee4] bg-white">
          <FreeDeliveryProgress subtotal={totals.subtotal} />
        </div>

        <div className="space-y-4">
          {lines.map((line) => (
            <CartLineItem key={`${line.productId}-${line.variantLabel}`} line={line} />
          ))}
        </div>
      </div>

      <OrderSummary lines={lines} subtotal={totals.subtotal} deliveryCharge={totals.deliveryCharge} total={totals.total}>
        <Link href="/checkout" className="btn-pill-primary btn-block">
          Proceed to checkout
        </Link>
        <Link
          href="/shop"
          className="block text-center text-sm font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
        >
          Continue shopping
        </Link>
      </OrderSummary>
    </div>
  );
}
