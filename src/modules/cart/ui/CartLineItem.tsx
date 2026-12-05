"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCartStore } from "@/modules/cart/cart-store";
import { formatPrice } from "@/shared/lib/money";
import type { CartLine } from "@/modules/cart/cart-store";

interface CartLineItemProps {
  line: CartLine;
  /** Compact mode used inside the drawer */
  compact?: boolean;
  onLinkClick?: () => void;
}

export default function CartLineItem({ line, compact, onLinkClick }: CartLineItemProps) {
  const updateQty = useCartStore((s) => s.updateQty);
  const removeLine = useCartStore((s) => s.removeLine);
  const [removed, setRemoved] = useState(false);
  const [removedLine, setRemovedLine] = useState<CartLine | null>(null);

  const handleRemove = () => {
    setRemovedLine(line);
    setRemoved(true);
    removeLine(line.productId, line.variantLabel);
  };

  const handleUndo = () => {
    if (removedLine) {
      // Re-add the line at its previous qty
      useCartStore.getState().addLine({ ...removedLine, qty: removedLine.qty });
      setRemoved(false);
      setRemovedLine(null);
    }
  };

  if (removed) {
    return (
      <div className={`flex items-center justify-between gap-3 rounded-2xl border border-dashed border-[#e8eee4] bg-[var(--color-light)] ${compact ? "p-3" : "p-4 sm:p-5"}`}>
        <p className="text-sm text-gray-500">
          <span className="font-semibold text-[var(--color-dark)]">{line.name}</span> removed
        </p>
        <button
          type="button"
          onClick={handleUndo}
          className="text-xs font-bold text-[var(--color-primary)] underline-offset-2 hover:underline"
        >
          Undo
        </button>
      </div>
    );
  }

  const imgSize = compact ? 64 : 96;
  const imgClass = compact ? "h-16 w-16" : "h-20 w-20 sm:h-24 sm:w-24";

  return (
    <article className={`rounded-2xl border border-[#e8eee4] bg-white ${compact ? "p-3" : "p-4 sm:p-5"}`}>
      <div className={`flex gap-${compact ? "3" : "4"}`}>
        <Link
          href={`/product/${line.slug}`}
          onClick={onLinkClick}
          className={`relative ${imgClass} shrink-0 overflow-hidden rounded-xl bg-[var(--color-light)]`}
        >
          <Image
            src={line.image}
            alt={line.name}
            fill
            className="object-cover object-center"
            sizes={`${imgSize}px`}
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link
                href={`/product/${line.slug}`}
                onClick={onLinkClick}
                className={`block truncate font-bold text-[var(--color-dark)] transition-colors hover:text-[var(--color-primary)] ${compact ? "text-sm" : ""}`}
              >
                {line.name}
              </Link>
              <p className={`mt-0.5 text-gray-500 ${compact ? "text-xs" : "text-sm mt-1"}`}>
                {line.variantLabel}
                <span className="mx-1.5 text-gray-300">·</span>
                {formatPrice(line.price)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleRemove}
              className={`inline-flex shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 ${compact ? "h-7 w-7" : "h-9 w-9"}`}
              aria-label={`Remove ${line.name}`}
            >
              <svg className={compact ? "h-3 w-3" : "h-4 w-4"} fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
              </svg>
            </button>
          </div>

          <div className={`flex flex-wrap items-center justify-between gap-2 ${compact ? "mt-2" : "mt-4"}`}>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#e8eee4] px-1 py-0.5">
              <button
                type="button"
                onClick={() => updateQty(line.productId, line.variantLabel, line.qty - 1)}
                className={`qty-btn${compact ? " cart-drawer-qty" : ""}`}
                aria-label={`Decrease quantity of ${line.name}`}
              >
                −
              </button>
              <span className={`min-w-[2ch] text-center font-bold ${compact ? "text-sm" : ""}`}>{line.qty}</span>
              <button
                type="button"
                onClick={() => updateQty(line.productId, line.variantLabel, line.qty + 1)}
                className={`qty-btn${compact ? " cart-drawer-qty" : ""}`}
                aria-label={`Increase quantity of ${line.name}`}
                disabled={line.qty >= 20}
              >
                +
              </button>
            </div>
            <p className={`font-bold text-[var(--color-dark)] ${compact ? "text-sm" : "text-base"}`}>
              {formatPrice(line.price * line.qty)}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
