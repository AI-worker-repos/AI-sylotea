"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useCartStore } from "@/modules/cart/cart-store";
import { formatPrice } from "@/shared/lib/money";
import { computeOrderTotals } from "@/shared/lib/totals";
import CartLineItem from "@/modules/cart/ui/CartLineItem";
import FreeDeliveryProgress from "@/modules/cart/ui/FreeDeliveryProgress";

function isCheckoutFlow(pathname: string) {
  return pathname === "/cart" || pathname.startsWith("/checkout");
}

const ADD_TO_CART_DRAWER_TIMEOUT_MS = 2000;

export default function CartDrawer() {
  const pathname = usePathname();
  const hidden = isCheckoutFlow(pathname);
  const lines = useCartStore((s) => s.lines);
  const drawerOpen = useCartStore((s) => s.drawerOpen);
  const drawerAutoCloseToken = useCartStore((s) => s.drawerAutoCloseToken);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const [mounted, setMounted] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const skipRouteClose = useRef(true);

  const totals = computeOrderTotals(lines);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (skipRouteClose.current) {
      skipRouteClose.current = false;
      return;
    }
    closeDrawer();
  }, [pathname, closeDrawer]);

  useEffect(() => {
    if (!drawerOpen || drawerAutoCloseToken === null) return;

    const timeout = window.setTimeout(() => {
      const state = useCartStore.getState();
      if (
        state.drawerOpen &&
        state.drawerAutoCloseToken === drawerAutoCloseToken
      ) {
        state.closeDrawer();
      }
    }, ADD_TO_CART_DRAWER_TIMEOUT_MS);

    return () => window.clearTimeout(timeout);
  }, [drawerOpen, drawerAutoCloseToken]);

  useEffect(() => {
    if (!drawerOpen) return;
    closeButtonRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  useEffect(() => {
    if (!drawerOpen || hidden) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [drawerOpen, hidden]);

  if (!mounted || hidden) return null;

  const showTab = count > 0 && !drawerOpen;

  return (
    <>
      {showTab && (
        <button
          type="button"
          className="cart-fold-tab"
          onClick={openDrawer}
          aria-expanded={false}
          aria-controls="cart-drawer"
          aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}`}
        >
          <svg width={22} height={22} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          <span className="cart-fold-tab-label">Cart</span>
          <span className="cart-fold-tab-count">{count > 99 ? "99+" : count}</span>
        </button>
      )}

      {drawerOpen && (
        <button
          type="button"
          className="fixed inset-0 z-[100] bg-black/40"
          aria-label="Close cart"
          onClick={closeDrawer}
        />
      )}

      <aside
        id="cart-drawer"
        role="dialog"
        aria-modal={drawerOpen || undefined}
        aria-labelledby="cart-drawer-title"
        aria-hidden={!drawerOpen}
        inert={!drawerOpen}
        className={`cart-drawer${drawerOpen ? " is-open" : ""}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e8eee4] px-5 py-4">
          <div>
            <h2 id="cart-drawer-title" className="text-xl font-bold text-[var(--color-dark)]">
              Your cart
            </h2>
            <p className="text-sm text-gray-500">
              {count === 0 ? "Nothing here yet" : `${count} item${count === 1 ? "" : "s"}`}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeDrawer}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--color-dark)] transition-colors hover:bg-[var(--color-light)]"
            aria-label="Fold cart"
          >
            <svg width={18} height={18} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Free delivery progress */}
        {lines.length > 0 && (
          <div className="border-b border-[#e8eee4]">
            <FreeDeliveryProgress subtotal={totals.subtotal} compact />
          </div>
        )}

        {/* Line items */}
        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-light)] text-[var(--color-primary)]">
              <svg width={26} height={26} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <p className="font-semibold text-[var(--color-dark)]">Your cart is empty</p>
            <p className="mt-1 text-sm text-gray-500">Add tea, spices, or pantry staples to see them here.</p>
            <Link href="/shop" onClick={closeDrawer} className="btn-pill-primary mt-5">
              Start shopping
            </Link>
          </div>
        ) : (
          <ul className="flex-1 space-y-2.5 overflow-y-auto px-3 py-3">
            {lines.map((line) => (
              <li key={`${line.productId}-${line.variantLabel}`}>
                <CartLineItem line={line} compact onLinkClick={closeDrawer} />
              </li>
            ))}
          </ul>
        )}

        {/* Footer */}
        {lines.length > 0 && (
          <div className="border-t border-[#e8eee4] bg-[var(--color-light)] px-5 py-4">
            {/* Subtotal + delivery preview */}
            <div className="mb-3 space-y-1.5 text-sm">
              <div className="flex items-center justify-between text-gray-600">
                <span>Subtotal</span>
                <span className="font-bold text-[var(--color-dark)]">{formatPrice(totals.subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-gray-600">
                <span>Est. delivery</span>
                <span className={`font-semibold ${totals.deliveryCharge === 0 ? "text-green-600" : "text-[var(--color-dark)]"}`}>
                  {totals.deliveryCharge === 0 ? "FREE" : `up to ${formatPrice(totals.deliveryCharge)}`}
                </span>
              </div>
            </div>
            <Link href="/checkout" onClick={closeDrawer} className="btn-pill-primary btn-block">
              Checkout — {formatPrice(totals.total)}
            </Link>
            <Link
              href="/cart"
              onClick={closeDrawer}
              className="mt-3 block text-center text-sm font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
            >
              View full cart
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
