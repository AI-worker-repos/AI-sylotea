"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DisputeButton({ returnId }: { returnId: number }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return (
      <button
        type="button"
        className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
        onClick={() => setOpen(true)}
      >
        Dispute this decision
      </button>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const res = await fetch(`/api/customer/returns/${returnId}/dispute`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ disputeNote: note }),
          });
          const data = (await res.json()) as { ok?: boolean; error?: string };
          if (!res.ok || !data.ok) {
            setError(data.error ?? "Could not open dispute.");
            return;
          }
          router.refresh();
        } catch {
          setError("Network error.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <textarea
        required
        minLength={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        placeholder="Why are you disputing?"
        className="w-full rounded-lg border border-[#e8eee4] px-2 py-1.5 text-sm"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <button type="submit" disabled={busy} className="btn-pill-primary text-xs">
        {busy ? "…" : "Submit dispute"}
      </button>
    </form>
  );
}
