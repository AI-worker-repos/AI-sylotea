"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SettleButton({
  shipmentId,
}: {
  shipmentId: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSettle() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/shipments/${shipmentId}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settlementNote: "" }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not settle.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={busy}
        onClick={onSettle}
        className="rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60"
      >
        {busy ? "Settling…" : "Mark settled"}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
