"use client";

import { formatPrice } from "@/shared/lib/money";
import { FREE_DELIVERY_THRESHOLD } from "@/shared/config/delivery";

interface Props {
  subtotal: number;
  compact?: boolean;
}

export default function FreeDeliveryProgress({ subtotal, compact }: Props) {
  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const pct = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);
  const isFree = remaining === 0;

  return (
    <div className={compact ? "px-4 py-2.5" : "px-5 py-3"}>
      {isFree ? (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-green-700">
          <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          You qualify for FREE delivery! 🎉
        </p>
      ) : (
        <p className="text-xs text-gray-600">
          Add{" "}
          <strong className="text-[var(--color-primary)]">{formatPrice(remaining)}</strong>{" "}
          more to get <strong className="text-[var(--color-dark)]">FREE delivery</strong>
        </p>
      )}
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e8eee4]">
        <div
          className="h-full rounded-full bg-[var(--color-primary)] transition-all duration-500"
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={Math.round(pct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${Math.round(pct)}% to free delivery`}
        />
      </div>
    </div>
  );
}
