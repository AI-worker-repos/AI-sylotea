"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RETURN_REASONS } from "@/shared/db/schema";

const REASON_LABEL: Record<(typeof RETURN_REASONS)[number], string> = {
  damaged: "Damaged",
  wrong_item: "Wrong item",
  not_received: "Not received",
  other: "Other",
};

export default function ReturnRequestForm({
  shipmentId,
  maxAmount,
}: {
  shipmentId: number;
  maxAmount: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof RETURN_REASONS)[number]>("damaged");
  const [amount, setAmount] = useState(maxAmount);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <p className="text-sm font-semibold text-green-700">
        Return requested. We will update you as it is reviewed.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm font-semibold text-[var(--color-primary)] hover:underline"
      >
        Request a return
      </button>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/customer/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shipmentId,
          reason,
          requestedAmountBdt: amount,
          customerNote: note,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not submit return.");
        return;
      }
      setDone(true);
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 border-t border-[#e8eee4] pt-3">
      {error && <p className="text-sm text-red-600">{error}</p>}
      <label className="block text-xs font-semibold text-gray-500">
        Reason
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value as typeof reason)}
          className="mt-1 block w-full rounded-lg border border-[#e8eee4] px-2 py-1.5 text-sm"
        >
          {RETURN_REASONS.map((r) => (
            <option key={r} value={r}>
              {REASON_LABEL[r]}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-xs font-semibold text-gray-500">
        Amount (৳, merchandise only)
        <input
          type="number"
          min={1}
          max={maxAmount}
          value={amount}
          onChange={(e) => setAmount(Math.floor(Number(e.target.value) || 0))}
          className="mt-1 block w-full rounded-lg border border-[#e8eee4] px-2 py-1.5 text-sm"
        />
      </label>
      <label className="block text-xs font-semibold text-gray-500">
        Note
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="mt-1 block w-full rounded-lg border border-[#e8eee4] px-2 py-1.5 text-sm"
        />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className="btn-pill-primary text-sm">
          {busy ? "Sending…" : "Submit return"}
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-sm text-gray-500"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
